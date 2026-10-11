"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { CloseIcon, LockIcon } from "@/components/app/icons";
import { Loaded } from "@/components/app/LoadStatus";
import { Card, Code, Hint } from "@/components/app/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ModuleState, StudentModule, Term } from "@/lib/types";
import { formatCode } from "@/lib/utils";
import { STATE_LABEL } from "./layout";
import { setParam } from "@/lib/url";
import { useMapView } from "./MapToggle";
import { ChainMap } from "./ChainMap";
import { ACCENT, GREY, INK } from "./Pill";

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

  const onPath = new Set(criticalPath);
  const selected = selectedCode ? modules.find((m) => m.code === selectedCode) ?? null : null;
  const select = (code: string | null) => setParam("module", code ?? "");

  return (
    <div className="swap grid grid-cols-12 items-start gap-5 narrow:grid-cols-1 narrow:gap-4">
      <Loaded id="map" />
      <Card aria-label="Map" style={{ "--i": 0 } as CSSProperties} className="col-span-9 flex flex-col gap-4 p-5 narrow:col-span-1 narrow:p-4">
        <ChainMap
          modules={modules}
          selectedCode={selectedCode}
          onSelect={select}
          onPath={onPath}
          critical={view === "critical"}
          label={(placed) => describe(placed, programme, selected, criticalPath)}
        />
        <MapLegend />
      </Card>

      <SelectedPanel module={selected} modules={modules} plan={plan} onClear={() => select(null)} />
    </div>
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
      <span className="inline-flex items-center gap-2">
        <svg width="28" height="14" viewBox="0 0 28 14" aria-hidden="true">
          <rect x="1" y="1" width="26" height="12" rx="6" fill="#FFFFFF" stroke="#9AA0A9" strokeWidth="1.2" strokeDasharray="3 2" />
        </svg>
        Link to another chain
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
  module: StudentModule | null;
  modules: StudentModule[];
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
  const needs = m.prerequisites.map((c) => byCode.get(c)).filter((x): x is StudentModule => !!x);
  const opens = modules.filter((x) => x.prerequisites.includes(m.code));
  const { sentence, register } = planFor(m, modules, plan);
  const needsEmpty = "Nothing. You can take it from your first term.";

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
          <span className="mono text-[24px] font-semibold">{m.pool ? "Choose one" : formatCode(m.code)}</span>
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
      {m.pool ? (
        <PoolList options={m.pool} />
      ) : (
        <>
          <ChainList code={m.code} modules={modules} fallback={needs} empty={needsEmpty} />
          <RelatedList heading="Opens" items={opens} empty="No later module depends on it." />
        </>
      )}
      {m.state === "locked" && !!m.reasons?.length && (
        <div>
          <h3 className="m-0 mb-1.5 text-[14px] font-semibold">Why it&apos;s locked</h3>
          <ul className="m-0 flex list-none flex-col gap-2 border-t border-hairline p-0 pt-3 text-[14px] leading-[1.5] text-ink-2">
            {m.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="m-0 text-[14px] leading-[1.5] text-ink-2">{sentence}</p>
      {register && (
        <Button asChild className="w-full">
          <Link href={`/register?add=${register}`}>Register for {formatCode(register)}</Link>
        </Button>
      )}
      {m.pool && (
        <Button asChild variant="ghost" className="w-full">
          <Link href="/register">Choose on the Register page</Link>
        </Button>
      )}
    </Card>
  );
}

// Each module's chain is fetched once per page load and shared between selections.
const chains = new Map<string, Promise<string[] | null>>();

function chainFor(code: string) {
  let chain = chains.get(code);
  if (!chain) {
    chain = fetch(`/api/modules/${code}/chain`)
      .then((r) => (r.ok ? (r.json() as Promise<{ code: string }[]>) : Promise.reject(new Error(String(r.status)))))
      .then((rows) => rows.map((r) => r.code))
      .catch(() => {
        chains.delete(code);
        return null;
      });
    chains.set(code, chain);
  }
  return chain;
}

/**
 * "Needs": the module's whole prerequisite chain from the database (recursive CTE), deepest first.
 * Shows the direct prerequisites until the chain arrives, so the server and first client render match.
 */
function ChainList({ code, modules, fallback, empty }: { code: string; modules: StudentModule[]; fallback: StudentModule[]; empty: string }) {
  const [loaded, setLoaded] = useState<{ code: string; chain: string[] } | null>(null);
  useEffect(() => {
    let live = true;
    chainFor(code).then((chain) => {
      if (live && chain) setLoaded({ code, chain });
    });
    return () => {
      live = false;
    };
  }, [code]);
  const chain = loaded?.code === code ? loaded.chain : null;
  const byCode = new Map(modules.map((x) => [x.code, x]));
  const items = chain ? chain.map((c) => byCode.get(c)).filter((x): x is StudentModule => !!x) : fallback;
  return <RelatedList heading="Needs" items={items} empty={empty} />;
}

/** The modules a placeholder slot can be filled with. */
function PoolList({ options }: { options: NonNullable<StudentModule["pool"]> }) {
  return (
    <div>
      <h3 className="m-0 mb-1.5 text-[14px] font-semibold">Options</h3>
      {options.map((x) => (
        <div key={x.code} className="flex flex-col gap-0.5 border-t border-hairline py-3">
          <Code className="text-[13px]">{x.code}</Code>
          <span className="text-[13px] text-ink-2">{x.title}</span>
        </div>
      ))}
    </div>
  );
}

function RelatedList({ heading, items, empty }: { heading: string; items: StudentModule[]; empty: string }) {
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
function planFor(m: StudentModule, modules: StudentModule[], plan: Term[]) {
  const byCode = new Map(modules.map((x) => [x.code, x]));
  const termOf = (code: string) => plan.find((t) => t.codes.includes(code))?.name;
  const opensIn = termOf(m.code) ? ` in ${termOf(m.code)}` : "";
  const code = formatCode(m.code);

  if (m.pool) {
    return {
      sentence: `Choose any one of these${opensIn ? `, planned for ${termOf(m.code)}` : ""}. It shows on your map once you register for it.`,
      register: null,
    };
  }
  if (m.state === "completed") return { sentence: `You've passed ${code}.`, register: null };
  if (m.state === "enrolled") {
    const next = modules.filter(
      (x) => x.prerequisites.includes(m.code) && x.prerequisites.every((p) => p === m.code || byCode.get(p)?.state === "completed"),
    );
    return {
      sentence: next.length
        ? `You're taking ${code} now. Pass it and ${joinAnd(next.map((x) => formatCode(x.code)))} open${next.length === 1 ? "s" : ""} next.`
        : `You're taking ${code} now.`,
      register: null,
    };
  }
  if (m.state === "ready") {
    return { sentence: `${code} is ready to take${opensIn ? `, planned for ${termOf(m.code)}` : ""}.`, register: m.code };
  }

  const missing = m.prerequisites.map((p) => byCode.get(p)).filter((x): x is StudentModule => !!x && x.state !== "completed");
  const steps = missing.map((x) =>
    x.state === "ready"
      ? `take ${formatCode(x.code)}${termOf(x.code) ? ` in ${termOf(x.code)}` : ""}`
      : x.state === "enrolled"
        ? `pass ${formatCode(x.code)} this semester`
        : `finish ${formatCode(x.code)}`,
  );
  // Prerequisites done but still locked (a grade, placement exam or class standing): say why.
  if (!steps.length) return { sentence: m.needs ?? `${code} isn't open to you yet.`, register: null };
  // More reasons than missing prerequisites: a grade, placement or standing rule applies too.
  const sentence =
    (m.reasons?.length ?? 0) > steps.length
      ? `Once you ${joinAnd(steps)} and meet the rest of the conditions above, ${code} opens${opensIn}.`
      : steps.length === 1
        ? `${capitalise(steps[0])} and ${code} opens${opensIn}.`
        : `Once you ${joinAnd(steps)}, ${code} opens${opensIn}.`;
  // The earliest module you can register for that leads here.
  const register = modules.find((x) => x.state === "ready" && leadsTo(x.code, m.code, byCode))?.code ?? null;
  return { sentence, register };
}

function leadsTo(from: string, to: string, byCode: Map<string, StudentModule>): boolean {
  const target = byCode.get(to);
  if (!target) return false;
  return target.prerequisites.some((p) => p === from || leadsTo(from, p, byCode));
}

function describe(placed: StudentModule[], programme: string, selected: StudentModule | null, path: string[]) {
  const name = (m: StudentModule) => (m.pool ? m.title : formatCode(m.code));
  const list = (s: ModuleState) => placed.filter((m) => m.state === s).map(name).join(", ") || "none";
  let text = `Prerequisite map for ${programme}. Completed: ${list("completed")}. In progress: ${list("enrolled")}. Ready to take: ${list("ready")}. Locked: ${list("locked")}.`;
  if (selected) {
    const opens = placed.filter((m) => m.prerequisites.includes(selected.code)).map(name);
    text += ` Selected: ${name(selected)}, which needs ${joinAnd(selected.prerequisites.map(formatCode)) || "nothing"} and opens ${joinAnd(opens) || "nothing"}.`;
  }
  const byCode = new Map(placed.map((m) => [m.code, m]));
  if (path.length) text += ` Critical path: ${path.map((c) => (byCode.has(c) ? name(byCode.get(c)!) : formatCode(c))).join(", ")}.`;
  return text;
}

function joinAnd(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
