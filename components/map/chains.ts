import type { StudentModule } from "@/lib/types";
import { PILL_H, PILL_W, type Placed } from "./layout";

// The map as separate prerequisite chains. Each module keeps one prerequisite
// as its parent, so every chain is a tree and its lines can't cross. A second
// prerequisite (or one in another chain) becomes a link label on the pill.

/** One module in a chain. `alsoNeeds` and `alsoOpens` are links that aren't drawn as lines. */
export type ChainNode = {
  m: StudentModule;
  depth: number;
  children: string[];
  alsoNeeds: string[];
  alsoOpens: string[];
};

/** `label` is short for chips; `title` is the first module's full title. */
export type Chain = { key: string; label: string; title: string; nodes: ChainNode[]; done: number };

/** A chain bigger than this splits at its first module, so no chain gets too wide to read. */
const SPLIT_OVER = 12;
/** Only branches at least this big leave as chains of their own. */
const SPLIT_MIN = 3;

export function buildChains(modules: StudentModule[]) {
  const byCode = new Map(modules.map((m) => [m.code, m]));
  const order = new Map(modules.map((m, i) => [m.code, i]));
  const prereqs = (code: string) => byCode.get(code)!.prerequisites.filter((p) => byCode.has(p));
  const opens = new Map<string, string[]>();
  for (const m of modules) for (const p of prereqs(m.code)) opens.set(p, [...(opens.get(p) ?? []), m.code]);

  // Longest run of prerequisites below each module. The catalogue rejects loops, so this ends.
  const depthMemo = new Map<string, number>();
  const depthOf = (code: string): number => {
    if (!depthMemo.has(code)) depthMemo.set(code, Math.max(-1, ...prereqs(code).map(depthOf)) + 1);
    return depthMemo.get(code)!;
  };

  // The prerequisite drawn as a line. Prefer one that would otherwise sit alone (no
  // prerequisites, opens only this), then the deepest, then the earliest on the form.
  const lonely = (p: string) => !prereqs(p).length && opens.get(p)!.length === 1;
  const parent = new Map<string, string>();
  for (const m of modules) {
    const ps = prereqs(m.code);
    if (!ps.length) continue;
    const [pick] = [...ps].sort((a, b) => Number(lonely(b)) - Number(lonely(a)) || depthOf(b) - depthOf(a) || order.get(a)! - order.get(b)!);
    parent.set(m.code, pick);
  }

  const childrenOf = (code: string) => modules.filter((m) => parent.get(m.code) === code).map((m) => m.code);
  const sizeOf = (code: string): number => 1 + childrenOf(code).reduce((n, c) => n + sizeOf(c), 0);

  // Split chains that are too big: their larger branches become chains of their own.
  const split = (root: string) => {
    if (sizeOf(root) <= SPLIT_OVER) return;
    for (const c of childrenOf(root)) {
      if (sizeOf(c) >= SPLIT_MIN) {
        parent.delete(c);
        split(c);
      }
    }
  };
  for (const m of modules) if (!parent.has(m.code)) split(m.code);

  const chains: Chain[] = [];
  const loose: ChainNode[] = [];
  const chainOf = new Map<string, string>();
  const node = (code: string, depth: number): ChainNode => {
    const children = childrenOf(code);
    return {
      m: byCode.get(code)!,
      depth,
      children,
      alsoNeeds: prereqs(code).filter((p) => p !== parent.get(code)),
      alsoOpens: (opens.get(code) ?? []).filter((c) => !children.includes(c)),
    };
  };

  for (const m of modules) {
    if (parent.has(m.code)) continue;
    const nodes: ChainNode[] = [];
    const walk = (code: string, depth: number) => {
      const n = node(code, depth);
      nodes.push(n);
      n.children.forEach((c) => walk(c, depth + 1));
    };
    walk(m.code, 0);
    if (nodes.length === 1) {
      loose.push(nodes[0]);
      chainOf.set(m.code, LOOSE);
      continue;
    }
    nodes.forEach((n) => chainOf.set(n.m.code, m.code));
    chains.push({ key: m.code, label: m.shortTitle ?? m.title, title: m.title, nodes, done: nodes.filter((n) => n.m.state === "completed").length });
  }
  return { chains, loose, chainOf };
}

/** Key for the group of modules with no chain. */
export const LOOSE = "none";

/* ----------------------------------------------------------------- layout */

const COL = PILL_W + 40;
const ROW_GAP = 22;
/** Height of one link label under a pill. */
export const TAG_H = 26;
const PAD = 18;

export type ChainTag = { key: string; code: string; kind: "needs" | "opens"; first: boolean; x: number; y: number };

/**
 * Columns are steps along the chain; each branch end gets its own row and a
 * module shares the row of its first follow-on, so the first line runs straight.
 */
export function placeChain(chain: Chain) {
  const byCode = new Map(chain.nodes.map((n) => [n.m.code, n]));
  const rowOf = new Map<string, number>();
  let rows = 0;
  const visit = (code: string) => {
    const n = byCode.get(code)!;
    if (!n.children.length) rowOf.set(code, rows++);
    else {
      n.children.forEach(visit);
      rowOf.set(code, rowOf.get(n.children[0])!);
    }
  };
  visit(chain.key);

  // A row grows to fit the link labels of the pills in it.
  const tagCount = (n: ChainNode) => n.alsoNeeds.length + n.alsoOpens.length;
  const heights = Array.from({ length: rows }, (_, r) =>
    Math.max(...chain.nodes.filter((n) => rowOf.get(n.m.code) === r).map((n) => PILL_H + tagCount(n) * TAG_H)),
  );
  const top: number[] = [];
  heights.reduce((y, h, r) => ((top[r] = y), y + h + ROW_GAP), PAD);

  const placed: Placed[] = chain.nodes.map((n) => ({ ...n.m, x: PAD + n.depth * COL, y: top[rowOf.get(n.m.code)!] }));
  const at = new Map(placed.map((p) => [p.code, p]));

  const edges = chain.nodes.flatMap((n) =>
    n.children.map((c) => ({ from: n.m.code, to: c, d: elbow(at.get(n.m.code)!, at.get(c)!) })),
  );

  const tags: ChainTag[] = chain.nodes.flatMap((n) => {
    const p = at.get(n.m.code)!;
    const links = [
      ...n.alsoNeeds.map((code) => ({ code, kind: "needs" as const, first: n.depth === 0 })),
      ...n.alsoOpens.map((code) => ({ code, kind: "opens" as const, first: !n.children.length })),
    ];
    return links.map((l, i) => ({ ...l, key: `${n.m.code}-${l.kind}-${l.code}`, x: p.x, y: p.y + PILL_H + 4 + i * TAG_H }));
  });

  const depth = Math.max(...chain.nodes.map((n) => n.depth));
  return {
    placed,
    edges,
    tags,
    width: PAD * 2 + depth * COL + PILL_W,
    height: top[rows - 1] + heights[rows - 1] + PAD,
  };
}

/** Prerequisite `a` into module `b`, one column on: straight along a row, or down the gap between columns. */
function elbow(a: Placed, b: Placed) {
  const ay = a.y + PILL_H / 2;
  const by = b.y + PILL_H / 2;
  const x1 = a.x + PILL_W;
  if (ay === by) return `M${x1} ${ay} H${b.x}`;
  const mx = (x1 + b.x) / 2;
  const r = Math.min(12, (by - ay) / 2);
  return `M${x1} ${ay} H${mx - r} Q${mx} ${ay} ${mx} ${ay + r} V${by - r} Q${mx} ${by} ${mx + r} ${by} H${b.x}`;
}
