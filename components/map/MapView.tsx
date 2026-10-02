"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { CSSProperties, KeyboardEvent } from "react";
import { CloseIcon, LockIcon } from "@/components/app/icons";
import { Loaded } from "@/components/app/LoadStatus";
import { Card, Code, Hint } from "@/components/app/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ModuleState, StudentModule, Term } from "@/lib/types";
import { cn } from "@/lib/utils";
import { edgePath, PILL_H, PILL_W, placeModules, STATE_LABEL, type Placed } from "./layout";
import { setParam } from "@/lib/url";
import { useMapView } from "./MapToggle";

const INK = "#15171C";
const ACCENT = "#2440D6";
const GREY = "#C2C7CE";

export function MapView({
  modules,
  criticalPath,
  plan,
  programme,
  defaultSelected,
}: {
  modules: StudentModule[];
  criticalPath: string[];
  plan: Term[];
  programme: string;
  defaultSelected: string | null;
}) {
  const params = useSearchParams();
  const view = useMapView();
  const requested = params.get("module");
  const selectedCode = params.has("module")
    ? modules.some((m) => m.code === requested)
      ? requested
      : null
    : defaultSelected;

  const { placed, width, height, columns } = placeModules(modules);
  const byCode = new Map(placed.map((m) => [m.code, m]));
  const onPath = new Set(criticalPath);
  const selected = selectedCode ? byCode.get(selectedCode) ?? null : null;
  const fade = (on: boolean) => (view === "critical" && !on ? 0.14 : 1);

  const edges = placed.flatMap((m) =>
    m.prerequisites
      .filter((p) => byCode.has(p))
      .map((p) => {
        const from = byCode.get(p)!;
        const touchesSelected = selectedCode === p || selectedCode === m.code;
        return { key: `${p}-${m.code}`, d: edgePath(from, m), into: m.state, touchesSelected, on: onPath.has(p) && onPath.has(m.code) };
      }),
  );
  // Edges touching the selection draw last, on top.
  edges.sort((a, b) => Number(a.touchesSelected) - Number(b.touchesSelected));

  const select = (code: string | null) => setParam("module", code ?? "");

  return (
    <div className="swap grid grid-cols-12 items-start gap-5 narrow:grid-cols-1 narrow:gap-4">
      <Loaded id="map" />
      <Card aria-label="Map" style={{ "--i": 0 } as CSSProperties} className="col-span-9 flex flex-col gap-4 p-5 narrow:col-span-1 narrow:p-4">
        <div className="dots-app overflow-x-auto rounded-[14px] px-4 pt-3 pb-5">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            width="100%"
            role="group"
            aria-label={describe(placed, programme, selected, criticalPath)}
            className="block min-w-[720px] overflow-visible"
          >
            <g fontFamily="var(--font-mono), monospace" fontSize="13" fontWeight="500" fill="#6B707A" textAnchor="middle" aria-hidden="true">
              {columns.map((x, i) => (
                <text key={x} x={x + PILL_W / 2} y="40">
                  Year {i + 1}
                </text>
              ))}
            </g>
            <g fill="none" strokeLinecap="round" aria-hidden="true">
              {edges.map((e) => (
                <path
                  key={e.key}
                  d={e.d}
                  className="crit-fade"
                  style={{ opacity: fade(e.on) }}
                  stroke={e.touchesSelected || e.into === "ready" ? ACCENT : e.into === "locked" ? GREY : INK}
                  strokeWidth={e.touchesSelected ? 4 : 2.5}
                  strokeDasharray={!e.touchesSelected && e.into === "locked" ? "2 7" : undefined}
                />
              ))}
            </g>
            {placed.map((m) => (
              <Pill
                key={m.code}
                m={m}
                selected={m.code === selectedCode}
                opacity={fade(onPath.has(m.code))}
                onSelect={() => select(m.code === selectedCode ? null : m.code)}
              />
            ))}
          </svg>
        </div>
        <Hint className="-mt-2 hidden px-1.5 narrow:block">Scroll the map sideways to see all four years.</Hint>
        <MapLegend />
      </Card>

      <SelectedPanel module={selected} modules={placed} plan={plan} onClear={() => select(null)} />
    </div>
  );
}

function Pill({ m, selected, opacity, onSelect }: { m: Placed; selected: boolean; opacity: number; onSelect: () => void }) {
  const cx = m.x + PILL_W / 2;
  const shifted = m.state === "enrolled" || m.state === "locked";
  const tx = shifted ? cx + 8 : cx;
  const code = { completed: "#FFFFFF", enrolled: INK, ready: "#1A30A8", locked: "#4A4F59" }[m.state];
  const title = { completed: "#C9CDD3", enrolled: "#4A4F59", ready: "#4A4F59", locked: "#5B606A" }[m.state];
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect();
    }
  };
  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${m.code} ${m.title}, ${STATE_LABEL[m.state].toLowerCase()}`}
      onClick={onSelect}
      onKeyDown={onKey}
      className="crit-fade group/pill cursor-pointer outline-none"
      style={{ opacity }}
    >
      {/* Keyboard focus ring (SVG groups can't take a CSS outline). */}
      <rect
        x={m.x - 9}
        y={m.y - 9}
        width={PILL_W + 18}
        height={PILL_H + 18}
        rx={35}
        fill="none"
        stroke={ACCENT}
        strokeWidth="3"
        className="opacity-0 group-focus-visible/pill:opacity-100"
      />
      {selected && <rect x={m.x - 6} y={m.y - 6} width={PILL_W + 12} height={PILL_H + 12} rx={32} fill="none" stroke={ACCENT} strokeWidth="2.5" />}
      {m.state === "ready" && <rect x={m.x - 5} y={m.y - 5} width={PILL_W + 10} height={PILL_H + 10} rx={31} fill={ACCENT} fillOpacity="0.12" />}
      <rect
        x={m.x}
        y={m.y}
        width={PILL_W}
        height={PILL_H}
        rx={PILL_H / 2}
        fill={m.state === "completed" ? INK : m.state === "locked" ? "#EEF0F2" : "#FFFFFF"}
        stroke={m.state === "ready" ? ACCENT : m.state === "enrolled" ? INK : m.state === "locked" ? GREY : undefined}
        strokeWidth={m.state === "ready" ? 2.5 : m.state === "enrolled" ? 2 : 1.5}
        className={cn(m.state !== "completed" && "[transition:fill_160ms_ease] group-hover/pill:fill-[#F6F7F5]")}
      />
      {m.state === "enrolled" && <circle cx={m.x + 20} cy={m.y + PILL_H / 2} r="5" fill={INK} />}
      {m.state === "locked" && (
        <g transform={`translate(${m.x + 13} ${m.y + 18})`} fill="none" stroke="#6B707A" strokeWidth="1.8" strokeLinecap="round">
          <rect x="1" y="7" width="12" height="9" rx="2" />
          <path d="M3.5 7V5a3.5 3.5 0 0 1 7 0v2" />
        </g>
      )}
      <text x={tx} y={m.y + 23} textAnchor="middle" fontFamily="var(--font-mono), monospace" fontSize="13" fontWeight="600" fill={code}>
        {m.code}
      </text>
      <text x={tx} y={m.y + 40} textAnchor="middle" fontFamily="var(--font-body), sans-serif" fontSize="11.5" fill={title}>
        {m.shortTitle ?? m.title}
      </text>
    </g>
  );
}

function MapLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-[22px] gap-y-2 px-1.5 text-[13px] text-ink-2">
      <span className="inline-flex items-center gap-2">
        <svg width="28" height="14" viewBox="0 0 28 14" aria-hidden="true">
          <rect x="1" y="1" width="26" height="12" rx="6" fill={INK} />
        </svg>
        Completed
      </span>
      <span className="inline-flex items-center gap-2">
        <svg width="28" height="14" viewBox="0 0 28 14" aria-hidden="true">
          <rect x="1" y="1" width="26" height="12" rx="6" fill="#FFFFFF" stroke={INK} strokeWidth="1.5" />
          <circle cx="8" cy="7" r="2" fill={INK} />
        </svg>
        In progress
      </span>
      <span className="inline-flex items-center gap-2">
        <svg width="28" height="14" viewBox="0 0 28 14" aria-hidden="true">
          <rect x="1.25" y="1.25" width="25.5" height="11.5" rx="5.75" fill="#FFFFFF" stroke={ACCENT} strokeWidth="2" />
        </svg>
        Ready to take
      </span>
      <span className="inline-flex items-center gap-2">
        <svg width="28" height="14" viewBox="0 0 28 14" aria-hidden="true">
          <rect x="1" y="1" width="26" height="12" rx="6" fill="#EEF0F2" stroke={GREY} strokeWidth="1.2" />
        </svg>
        Locked
      </span>
      <span className="ml-auto inline-flex items-center gap-2 narrow:ml-0">
        <svg width="28" height="8" viewBox="0 0 28 8" aria-hidden="true">
          <path d="M2 4 H26" stroke={GREY} strokeWidth="2.5" strokeLinecap="round" strokeDasharray="2 6" />
        </svg>
        Not open to you yet
      </span>
    </div>
  );
}

/* --------------------------------------------------------- selected panel */

export function StateBadge({ state, short = false }: { state: ModuleState; short?: boolean }) {
  const variant = ({ completed: "done", enrolled: "enrolled", ready: "ready", locked: "locked" } as const)[state];
  const label = short && state === "ready" ? "Ready" : STATE_LABEL[state];
  return (
    <Badge variant={variant}>
      {state === "locked" && !short && <LockIcon size={12} />}
      {label}
    </Badge>
  );
}

function SelectedPanel({
  module: m,
  modules,
  plan,
  onClear,
}: {
  module: Placed | null;
  modules: Placed[];
  plan: Term[];
  onClear: () => void;
}) {
  if (!m) {
    return (
      <Card as="aside" aria-label="Selected module" style={{ "--i": 1 } as CSSProperties} className="col-span-3 flex flex-col gap-3 p-6 narrow:col-span-1 narrow:p-5">
        <Hint className="font-semibold">Selected module</Hint>
        <p className="m-0 text-[15px] leading-[1.5] text-ink-2">
          Select a module on the map to see what it needs, what it opens, and when you can take it.
        </p>
      </Card>
    );
  }

  const byCode = new Map(modules.map((x) => [x.code, x]));
  const needs = m.prerequisites.map((c) => byCode.get(c)).filter((x): x is Placed => !!x);
  const opens = modules.filter((x) => x.prerequisites.includes(m.code));
  const { sentence, register } = planFor(m, modules, plan);

  return (
    <Card as="aside" aria-labelledby="sel-h" style={{ "--i": 1 } as CSSProperties} className="col-span-3 flex flex-col gap-5 p-6 narrow:col-span-1 narrow:p-5">
      <div className="flex items-center justify-between">
        <Hint className="font-semibold">Selected module</Hint>
        <Button variant="icon" size="icon" aria-label="Clear selection" onClick={onClear} className="-my-2 -mr-2">
          <CloseIcon size={16} />
        </Button>
      </div>
      <div className="flex flex-col gap-2">
        <StateBadge state={m.state} />
        <h2 id="sel-h" className="m-0 flex flex-col gap-1">
          <span className="mono text-[24px] font-semibold">{m.code}</span>
          <span className="text-[17px] font-semibold">{m.title}</span>
        </h2>
      </div>
      <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-[14px]">
        <dt className="text-hint">Credits</dt>
        <dd className="m-0">{m.credits}</dd>
        <dt className="text-hint">Year</dt>
        <dd className="m-0">{m.year}</dd>
        <dt className="text-hint">Offered</dt>
        <dd className="m-0">{m.offered}</dd>
      </dl>
      <RelatedList heading="Needs" items={needs} empty="Nothing. You can take it from your first term." />
      <RelatedList heading="Opens" items={opens} empty="No later module depends on it." />
      <p className="m-0 text-[14px] leading-[1.5] text-ink-2">{sentence}</p>
      {register && (
        <Button asChild className="w-full">
          <Link href={`/register?add=${register}`}>Register for {register}</Link>
        </Button>
      )}
    </Card>
  );
}

function RelatedList({ heading, items, empty }: { heading: string; items: Placed[]; empty: string }) {
  return (
    <div>
      <h3 className="m-0 mb-1.5 text-[14px] font-semibold">{heading}</h3>
      {items.length ? (
        items.map((x) => (
          <div key={x.code} className="flex items-center justify-between gap-2.5 border-t border-hairline py-3">
            <span className="flex min-w-0 flex-col gap-0.5">
              <Code className="text-[13px]">{x.code}</Code>
              <span className="text-[13px] text-ink-2">{x.shortTitle ?? x.title}</span>
            </span>
            <StateBadge state={x.state} short />
          </div>
        ))
      ) : (
        <p className="m-0 border-t border-hairline pt-3 text-[13px] text-hint">{empty}</p>
      )}
    </div>
  );
}

/** One plain sentence about when the module fits, and which module to register for. */
function planFor(m: Placed, modules: Placed[], plan: Term[]) {
  const byCode = new Map(modules.map((x) => [x.code, x]));
  const termOf = (code: string) => plan.find((t) => t.codes.includes(code))?.name;
  const opensIn = termOf(m.code) ? ` in ${termOf(m.code)}` : "";

  if (m.state === "completed") return { sentence: `You've passed ${m.code}.`, register: null };
  if (m.state === "enrolled") {
    const next = modules.filter(
      (x) => x.prerequisites.includes(m.code) && x.prerequisites.every((p) => p === m.code || byCode.get(p)?.state === "completed"),
    );
    return {
      sentence: next.length
        ? `You're taking ${m.code} now. Pass it and ${joinAnd(next.map((x) => x.code))} open${next.length === 1 ? "s" : ""} next.`
        : `You're taking ${m.code} now.`,
      register: null,
    };
  }
  if (m.state === "ready") {
    return { sentence: `${m.code} is ready to take${opensIn ? `, planned for ${termOf(m.code)}` : ""}.`, register: m.code };
  }

  const missing = m.prerequisites.map((p) => byCode.get(p)).filter((x): x is Placed => !!x && x.state !== "completed");
  const steps = missing.map((x) =>
    x.state === "ready"
      ? `take ${x.code}${termOf(x.code) ? ` in ${termOf(x.code)}` : ""}`
      : x.state === "enrolled"
        ? `pass ${x.code} this semester`
        : `finish ${x.code}`,
  );
  const sentence =
    steps.length === 1
      ? `${capitalise(steps[0])} and ${m.code} opens${opensIn}.`
      : `Once you ${joinAnd(steps)}, ${m.code} opens${opensIn}.`;
  // The earliest module you can register for that leads here.
  const register = modules.find((x) => x.state === "ready" && leadsTo(x.code, m.code, byCode))?.code ?? null;
  return { sentence, register };
}

function leadsTo(from: string, to: string, byCode: Map<string, Placed>): boolean {
  const target = byCode.get(to);
  if (!target) return false;
  return target.prerequisites.some((p) => p === from || leadsTo(from, p, byCode));
}

function describe(placed: Placed[], programme: string, selected: Placed | null, path: string[]) {
  const list = (s: ModuleState) => placed.filter((m) => m.state === s).map((m) => m.code).join(", ") || "none";
  let text = `Prerequisite map for ${programme} in four year columns. Completed: ${list("completed")}. In progress: ${list("enrolled")}. Ready to take: ${list("ready")}. Locked: ${list("locked")}.`;
  if (selected) {
    const opens = placed.filter((m) => m.prerequisites.includes(selected.code)).map((m) => m.code);
    text += ` Selected: ${selected.code}, which needs ${joinAnd(selected.prerequisites) || "nothing"} and opens ${joinAnd(opens) || "nothing"}.`;
  }
  if (path.length) text += ` Critical path: ${path.join(", ")}.`;
  return text;
}

function joinAnd(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
