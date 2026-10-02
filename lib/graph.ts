import type { Module, ModuleState } from "./types";

// Prerequisite-graph logic shared by the server (sample data) and the client
// (the admin loop check). An edge runs from a prerequisite to the module that
// needs it. In the database version, chains come from a recursive CTE; the
// topological sort stays the same.

type Graph = Pick<Module, "code" | "prerequisites">;

/**
 * completed: passed; enrolled: taking it this term; ready: every
 * prerequisite completed and not taken; locked: otherwise.
 */
export function moduleState(m: Graph, completed: ReadonlySet<string>, enrolled: ReadonlySet<string>): ModuleState {
  if (completed.has(m.code)) return "completed";
  if (enrolled.has(m.code)) return "enrolled";
  return m.prerequisites.every((p) => completed.has(p)) ? "ready" : "locked";
}

/**
 * Kahn's algorithm. Returns modules in topological order with their level
 * (longest prerequisite chain beneath them). If some modules never reach
 * in-degree zero, the graph has a cycle and `hasCycle` is true.
 */
export function topoSort(modules: readonly Graph[]) {
  const codes = new Set(modules.map((m) => m.code));
  const inDegree = new Map<string, number>();
  const out = new Map<string, string[]>();
  for (const m of modules) {
    const prereqs = m.prerequisites.filter((p) => codes.has(p));
    inDegree.set(m.code, prereqs.length);
    for (const p of prereqs) out.set(p, [...(out.get(p) ?? []), m.code]);
  }

  const level = new Map<string, number>();
  const queue = modules.filter((m) => inDegree.get(m.code) === 0).map((m) => m.code);
  for (const c of queue) level.set(c, 0);
  const order: string[] = [];
  while (queue.length) {
    const c = queue.shift()!;
    order.push(c);
    for (const next of out.get(c) ?? []) {
      level.set(next, Math.max(level.get(next) ?? 0, (level.get(c) ?? 0) + 1));
      const d = inDegree.get(next)! - 1;
      inDegree.set(next, d);
      if (d === 0) queue.push(next);
    }
  }
  return { order, level, hasCycle: order.length < modules.length };
}

/** Every module that `code` needs, directly or through other modules. */
export function ancestors(modules: readonly Graph[], code: string): Set<string> {
  const byCode = new Map(modules.map((m) => [m.code, m]));
  const seen = new Set<string>();
  const stack = [...(byCode.get(code)?.prerequisites ?? [])];
  while (stack.length) {
    const c = stack.pop()!;
    if (seen.has(c)) continue;
    seen.add(c);
    stack.push(...(byCode.get(c)?.prerequisites ?? []));
  }
  return seen;
}

/** Modules that list `code` as a direct prerequisite. */
export function dependents<T extends Graph>(modules: readonly T[], code: string): T[] {
  return modules.filter((m) => m.prerequisites.includes(code));
}

/**
 * The longest remaining chain: each module still to take (ready or locked)
 * counts 1, completed and in-progress modules count 0. The path ends at the
 * module with the longest chain and includes every prerequisite that ties
 * for longest on the way down, so a module with two equal prerequisites
 * keeps both.
 */
export function criticalPath(modules: readonly Graph[], state: ReadonlyMap<string, ModuleState>): Set<string> {
  const { order, hasCycle } = topoSort(modules);
  const path = new Set<string>();
  if (hasCycle) return path;
  const byCode = new Map(modules.map((m) => [m.code, m]));
  const dist = new Map<string, number>();
  for (const c of order) {
    const s = state.get(c);
    const own = s === "ready" || s === "locked" ? 1 : 0;
    const below = Math.max(0, ...byCode.get(c)!.prerequisites.map((p) => dist.get(p) ?? 0));
    dist.set(c, own + below);
  }
  let end: string | null = null;
  for (const c of order) if (end === null || dist.get(c)! > dist.get(end)!) end = c;
  if (end === null || dist.get(end) === 0) return path;

  const visit = (c: string) => {
    if (path.has(c)) return;
    path.add(c);
    const prereqs = byCode.get(c)!.prerequisites.filter((p) => byCode.has(p));
    if (!prereqs.length) return;
    const best = Math.max(...prereqs.map((p) => dist.get(p)!));
    for (const p of prereqs) if (dist.get(p) === best) visit(p);
  };
  visit(end);
  return path;
}

/**
 * Would giving `code` these prerequisites create a loop? Runs Kahn's
 * algorithm over the edited graph; on a cycle, returns each offending
 * prerequisite with the chain that leads from `code` back to it
 * (e.g. SWE3050 → SWE4050 → SWE4060).
 */
export function findLoops(modules: readonly Graph[], code: string, prerequisites: readonly string[]) {
  const edited = modules.map((m) => (m.code === code ? { code, prerequisites: [...prerequisites] } : m));
  if (!topoSort(edited).hasCycle) return [];

  const loops: { prerequisite: string; chain: string[] }[] = [];
  for (const p of prerequisites) {
    const chain = chainBetween(modules, code, p);
    if (chain) loops.push({ prerequisite: p, chain });
  }
  return loops;
}

/** Shortest dependency chain from `from` up to `to`, or null if `to` doesn't depend on `from`. */
function chainBetween(modules: readonly Graph[], from: string, to: string): string[] | null {
  if (from === to) return [from];
  const prev = new Map<string, string>();
  const queue = [from];
  const seen = new Set([from]);
  while (queue.length) {
    const c = queue.shift()!;
    for (const d of dependents(modules, c)) {
      if (seen.has(d.code)) continue;
      seen.add(d.code);
      prev.set(d.code, c);
      if (d.code === to) {
        const chain = [to];
        while (chain[0] !== from) chain.unshift(prev.get(chain[0])!);
        return chain;
      }
      queue.push(d.code);
    }
  }
  return null;
}
