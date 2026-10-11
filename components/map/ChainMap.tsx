"use client";

import { useSearchParams } from "next/navigation";
import type { KeyboardEvent, ReactNode } from "react";
import { LockIcon } from "@/components/app/icons";
import { Hint } from "@/components/app/ui";
import type { StudentModule } from "@/lib/types";
import { setParam } from "@/lib/url";
import { cn, formatCode } from "@/lib/utils";
import { buildChains, LOOSE, placeChain, TAG_H, type Chain, type ChainNode, type ChainTag } from "./chains";
import { PILL_W, STATE_LABEL } from "./layout";
import { ACCENT, Edges, GREY, INK, Pill, type MapEdge } from "./Pill";

const ALL = "all";

type Props = {
  modules: StudentModule[];
  selectedCode: string | null;
  onSelect: (code: string | null) => void;
  onPath: Set<string>;
  critical: boolean;
  label: (placed: StudentModule[]) => string;
};

/** The map, one prerequisite chain at a time. Links to other chains are labels you can follow, not lines. */
export function ChainMap(props: Props) {
  const { modules, selectedCode, onPath, critical } = props;
  const params = useSearchParams();
  const { chains, loose, chainOf } = buildChains(modules);
  const keys = [...chains.map((c) => c.key), ...(loose.length ? [LOOSE] : []), ALL];
  const asked = params.get("chain");
  const active = asked && keys.includes(asked) ? asked : ((selectedCode && chainOf.get(selectedCode)) ?? keys[0]);

  const byCode = new Map(modules.map((m) => [m.code, m]));
  const nameOf = (key: string) => (key === LOOSE ? "No prerequisites" : (chains.find((c) => c.key === key)?.label ?? ""));
  // Following a link shows the module in its own chain.
  const jump = (code: string) => {
    setParam("chain", null);
    setParam("module", code);
  };
  const shared = { ...props, byCode, chainName: (code: string) => nameOf(chainOf.get(code) ?? ""), jump };
  const shown = active === ALL ? chains : chains.filter((c) => c.key === active);

  return (
    <div className="flex flex-col gap-5">
      <ChainPicker
        chains={chains}
        loose={loose.length}
        active={active}
        hot={critical ? new Set([...onPath].map((c) => chainOf.get(c) ?? "")) : null}
      />
      {shown.map((chain) => (
        <section key={chain.key} aria-labelledby={`chain-${chain.key}`} className="flex flex-col gap-3">
          <ChainHeading id={`chain-${chain.key}`} title={`${chain.title} chain`} count={chain.nodes.length} done={chain.done} />
          <ChainCanvas chain={chain} {...shared} />
          <ChainOutline chain={chain} {...shared} />
        </section>
      ))}
      {(active === LOOSE || active === ALL) && loose.length > 0 && (
        <section aria-labelledby="chain-none" className="flex flex-col gap-3">
          <ChainHeading
            id="chain-none"
            title="No prerequisites"
            count={loose.length}
            done={loose.filter((n) => n.m.state === "completed").length}
            note="Nothing comes before these and nothing on your route needs them. Take them in any term."
          />
          <ul className="m-0 grid list-none grid-cols-3 gap-3 p-0 narrow:grid-cols-1">
            {loose.map((n) => (
              <li key={n.m.code}>
                <ModuleRow n={n} {...shared} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {critical && !shown.some((c) => c.nodes.some((n) => onPath.has(n.m.code))) && active !== ALL && (
        <Hint>Your critical path runs through other chains. The highlighted chips show where.</Hint>
      )}
    </div>
  );
}

type Shared = Props & {
  byCode: Map<string, StudentModule>;
  chainName: (code: string) => string;
  jump: (code: string) => void;
};

/* ----------------------------------------------------------------- picker */

function ChainPicker({ chains, loose, active, hot }: { chains: Chain[]; loose: number; active: string; hot: Set<string> | null }) {
  const chip = (key: string, label: string, count: string, spoken: string) => {
    const on = key === active;
    return (
      <button
        key={key}
        type="button"
        aria-pressed={on}
        aria-label={`${label}, ${spoken}${hot?.has(key) ? ", on your critical path" : ""}`}
        onClick={() => setParam("chain", key)}
        className={cn(
          "inline-flex h-10 shrink-0 snap-start items-center gap-2 rounded-full border px-4 text-[14px] font-semibold transition-[background-color,border-color] duration-150",
          on ? "border-ink bg-ink text-white" : "border-edge bg-card text-ink hover-fine:border-[#B9BEC6]",
        )}
      >
        {hot?.has(key) && <span aria-hidden="true" className={cn("size-2 rounded-full", on ? "bg-white" : "bg-accent")} />}
        <span className="max-w-[190px] truncate">{label}</span>
        {count && <span className={cn("mono text-[12px] font-medium", on ? "text-[#C9CDD3]" : "text-hint")}>{count}</span>}
      </button>
    );
  };
  return (
    <div role="group" aria-label="Prerequisite chains" className="-mx-1 flex flex-wrap gap-2 px-1 narrow:snap-x narrow:flex-nowrap narrow:overflow-x-auto narrow:pb-2">
      {chains.map((c) => chip(c.key, c.label, `${c.done}/${c.nodes.length}`, `${c.done} of ${c.nodes.length} done`))}
      {loose > 0 && chip(LOOSE, "No prerequisites", String(loose), `${loose} modules`)}
      {chip(ALL, "All chains", "", "every chain, one after another")}
    </div>
  );
}

function ChainHeading({ id, title, count, done, note }: { id: string; title: string; count: number; done: number; note?: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1">
      <h2 id={id} className="m-0 text-[17px] font-semibold">
        {title}
      </h2>
      <Hint>
        {note ?? `${count} modules · ${done} done. Labels under a module link to its other prerequisites.`}
      </Hint>
    </div>
  );
}

/* --------------------------------------------------- desktop: chain as a tree */

function ChainCanvas({ chain, selectedCode, onSelect, onPath, critical, label, byCode, chainName, jump }: Shared & { chain: Chain }) {
  const { placed, edges, tags, width, height } = placeChain(chain);
  const fade = (on: boolean) => (critical && !on ? 0.22 : 1);
  const state = new Map(placed.map((p) => [p.code, p.state]));
  const lines: MapEdge[] = edges
    .map((e) => ({
      key: `${e.from}-${e.to}`,
      ...e,
      into: state.get(e.to)!,
      touchesSelected: selectedCode === e.from || selectedCode === e.to,
      on: onPath.has(e.from) && onPath.has(e.to),
    }))
    .sort((a, b) => Number(a.touchesSelected) - Number(b.touchesSelected));

  return (
    <div className="dots-app overflow-x-auto rounded-[14px] narrow:hidden">
      {/* Shrinks to fit up to a fifth, then scrolls, so the text stays readable. */}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        role="group"
        aria-label={label(placed)}
        className="block overflow-visible"
        style={{ maxWidth: width, minWidth: width * 0.8 }}
      >
        <Edges edges={lines} opacity={(e) => fade(e.on)} />
        {placed.map((m) => (
          <Pill
            key={m.code}
            m={m}
            selected={m.code === selectedCode}
            opacity={fade(onPath.has(m.code))}
            onSelect={() => onSelect(m.code === selectedCode ? null : m.code)}
          />
        ))}
        {tags.map((t) => (
          <LinkTag key={t.key} tag={t} target={byCode.get(t.code)!} where={chainName(t.code)} onFollow={() => jump(t.code)} />
        ))}
      </svg>
    </div>
  );
}

const linkText = (kind: "needs" | "opens", first: boolean) => (first ? "" : "Also ") + (kind === "needs" ? "needs" : "opens");
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A dashed label under a pill naming a module it's linked to outside its line. */
function LinkTag({ tag, target, where, onFollow }: { tag: ChainTag; target: StudentModule; where: string; onFollow: () => void }) {
  const text = `${capital(linkText(tag.kind, tag.first))} ${formatCode(tag.code)}`;
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onFollow();
    }
  };
  const x = tag.x + 12;
  const w = PILL_W - 24;
  const h = TAG_H - 6;
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${text}, ${STATE_LABEL[target.state].toLowerCase()}${where ? `, in the ${where} chain` : ""}. Show it.`}
      onClick={onFollow}
      onKeyDown={onKey}
      className="group/tag cursor-pointer outline-none"
    >
      <rect x={x - 3} y={tag.y - 3} width={w + 6} height={h + 6} rx={(h + 6) / 2} fill="none" stroke={ACCENT} strokeWidth="2" className="opacity-0 group-focus-visible/tag:opacity-100" />
      <rect
        x={x}
        y={tag.y}
        width={w}
        height={h}
        rx={h / 2}
        fill="#FFFFFF"
        stroke="#9AA0A9"
        strokeWidth="1.2"
        strokeDasharray="4 3"
        className="[transition:fill_160ms_ease] group-hover/tag:fill-[#F1F2F4]"
      />
      <StateDot cx={x + 13} cy={tag.y + h / 2} state={target.state} />
      <text x={x + 24} y={tag.y + h / 2 + 4} fontFamily="var(--font-body), sans-serif" fontSize="11.5" fontWeight="600" fill="#4A4F59">
        {text}
      </text>
      <path d={`M${x + w - 16} ${tag.y + h / 2 - 3.5} l3.5 3.5 l-3.5 3.5`} fill="none" stroke="#6B707A" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function StateDot({ cx, cy, state }: { cx: number; cy: number; state: StudentModule["state"] }) {
  if (state === "completed") return <circle cx={cx} cy={cy} r="4" fill={INK} />;
  if (state === "enrolled") return <circle cx={cx} cy={cy} r="3.5" fill="#FFFFFF" stroke={INK} strokeWidth="1.8" />;
  if (state === "ready") return <circle cx={cx} cy={cy} r="3.5" fill="#FFFFFF" stroke={ACCENT} strokeWidth="2" />;
  return <circle cx={cx} cy={cy} r="3.5" fill="#EEF0F2" stroke={GREY} strokeWidth="1.5" />;
}

/* ------------------------------------------------ phone: chain as an outline */

function ChainOutline(props: Shared & { chain: Chain }) {
  const byNode = new Map(props.chain.nodes.map((n) => [n.m.code, n]));
  const branch = (code: string, nested: boolean): ReactNode => {
    const n = byNode.get(code)!;
    return (
      <li
        key={code}
        className={cn(
          "relative",
          // The tree's connectors: a rail down the left and a tick into each row.
          nested &&
            "pt-2 pl-5 before:absolute before:top-0 before:left-0 before:h-full before:w-0.5 before:bg-line last:before:h-[34px] after:absolute after:top-[34px] after:left-0 after:h-0.5 after:w-4 after:bg-line",
        )}
      >
        <ModuleRow n={n} {...props} />
        {n.children.length > 0 && <ul className="m-0 ml-[18px] list-none p-0">{n.children.map((c) => branch(c, true))}</ul>}
      </li>
    );
  };
  return (
    <ul aria-label={`${props.chain.label} chain`} className="m-0 hidden list-none p-0 narrow:block">
      {branch(props.chain.key, false)}
    </ul>
  );
}

// Locked rows show the lock icon instead, to leave room for the title.
const SHORT_STATE = { completed: "Done", enrolled: "Taking", ready: "Ready" } as const;

/** A module as a row with its link labels, used on phones and for modules with no chain. */
function ModuleRow({ n, selectedCode, onSelect, onPath, critical, byCode, chainName, jump }: Shared & { n: ChainNode }) {
  const m = n.m;
  const selected = m.code === selectedCode;
  const links = [
    ...n.alsoNeeds.map((code) => ({ code, kind: "needs" as const, first: n.depth === 0 })),
    ...n.alsoOpens.map((code) => ({ code, kind: "opens" as const, first: !n.children.length })),
  ];
  return (
    <div className={cn("flex flex-col gap-1.5 transition-opacity", critical && !onPath.has(m.code) && "opacity-40")}>
      <button
        type="button"
        aria-pressed={selected}
        onClick={() => onSelect(selected ? null : m.code)}
        className={cn(
          "flex min-h-[52px] w-full items-center gap-3 rounded-[18px] px-4 py-2 text-left transition-[background-color] duration-150",
          m.state === "completed" && "bg-ink text-white",
          m.state === "enrolled" && "border-2 border-ink bg-card",
          m.state === "ready" && "border-2 border-accent bg-card shadow-[0_0_0_4px_rgba(36,64,214,.12)]",
          m.state === "locked" && "border border-lock-line bg-hairline",
          m.state !== "completed" && "hover-fine:bg-muted-fill",
          selected && "outline-[2.5px] outline-offset-[3px] outline-accent outline-solid",
        )}
      >
        {m.state === "locked" && <LockIcon size={14} className="shrink-0 text-ink-3" />}
        {m.state === "enrolled" && <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-ink" />}
        <span className="flex min-w-0 flex-col">
          <span className={cn("mono text-[13px] font-semibold", m.state === "ready" && "text-accent-ink")}>
            {m.pool ? "Choose one" : formatCode(m.code)}
          </span>
          <span className={cn("truncate text-[12.5px]", m.state === "completed" ? "text-[#C9CDD3]" : "text-ink-2")}>{m.shortTitle ?? m.title}</span>
        </span>
        {m.state === "locked" ? (
          <span className="sr-only">Locked</span>
        ) : (
          <span className={cn("ml-auto shrink-0 text-[12px] font-semibold", m.state === "completed" ? "text-[#C9CDD3]" : m.state === "ready" ? "text-accent-ink" : "text-ink-2")}>
            {SHORT_STATE[m.state]}
          </span>
        )}
      </button>
      {links.map((l) => {
        const target = byCode.get(l.code)!;
        const where = chainName(l.code);
        return (
            <button
              key={`${l.kind}-${l.code}`}
              type="button"
              onClick={() => jump(l.code)}
              aria-label={`${capital(linkText(l.kind, l.first))} ${formatCode(l.code)}, ${STATE_LABEL[target.state].toLowerCase()}${where ? `, in the ${where} chain` : ""}. Show it.`}
              className="ml-3 inline-flex w-fit items-center gap-2 rounded-full border border-dashed border-[#9AA0A9] bg-card px-3 py-1 text-[12.5px] font-semibold whitespace-nowrap text-ink-2 hover-fine:bg-chip"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                <StateDot cx={5} cy={5} state={target.state} />
              </svg>
              {capital(linkText(l.kind, l.first))} {formatCode(l.code)}
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                <path d="M3.5 1.5 L7 5 L3.5 8.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
        );
      })}
    </div>
  );
}
