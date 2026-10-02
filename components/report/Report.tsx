import Link from "next/link";
import type { CSSProperties } from "react";
import { Loaded } from "@/components/app/LoadStatus";
import { Card, CardTitle, Code, Hint } from "@/components/app/ui";
import { Badge } from "@/components/ui/badge";
import { getCreditSummary, getCriticalPath, getPlan, getStudentModules } from "@/lib/data";
import type { CreditSummary, StudentModule, Term } from "@/lib/types";
import { SemesterChart } from "./SemesterChart";

export function loadReport() {
  return Promise.all([getCreditSummary(), getStudentModules(), getCriticalPath(), getPlan()]).then(([credits, modules, criticalPath, plan]) => ({
    credits,
    route: routeAhead(modules, criticalPath, plan),
  }));
}

export type ReportData = Awaited<ReturnType<typeof loadReport>>;

/** Ready modules, then locked ones on the critical path, each with its earliest term. */
function routeAhead(modules: StudentModule[], criticalPath: string[], plan: Term[]) {
  const termOf = (code: string) => plan.find((t) => t.codes.includes(code))?.name;
  const onPath = new Set(criticalPath);
  return [
    ...modules.filter((m) => m.state === "ready"),
    ...modules.filter((m) => m.state === "locked" && onPath.has(m.code)),
  ].map((m) => ({
    code: m.code,
    title: m.title,
    state: m.state,
    term: termOf(m.code) ? (m.state === "ready" ? termOf(m.code)! : `Earliest ${termOf(m.code)}`) : null,
  }));
}

export async function ReportUpdated({ data }: { data: Promise<ReportData> }) {
  const { credits } = await data;
  return <Hint className="text-[13px]">Updated {credits.updated}</Hint>;
}

export async function ReportContent({ data }: { data: Promise<ReportData> }) {
  const { credits, route } = await data;
  const remaining = credits.required - credits.completed - credits.inProgress;

  return (
    <div className="swap grid grid-cols-12 gap-5 narrow:grid-cols-1 narrow:gap-4 print:block print:space-y-4">
      <Loaded id="report" />

      <Card aria-labelledby="ov-h" style={{ "--i": 0 } as CSSProperties} className="col-span-5 flex flex-col gap-5 p-7 narrow:col-span-1 narrow:p-5 print:break-inside-avoid">
        <CardTitle id="ov-h">Progress to graduation</CardTitle>
        <div className="flex items-center gap-8 narrow:flex-col narrow:items-start narrow:gap-5">
          <ProgressRing credits={credits} remaining={remaining} />
          <ul className="m-0 flex list-none flex-col gap-4 p-0 text-[15px] narrow:flex-row narrow:flex-wrap narrow:gap-6">
            <Figure color="var(--ink)" label="Completed" value={credits.completed} />
            <Figure color="var(--accent)" label="In progress" value={credits.inProgress} />
            <Figure color="var(--track)" label="Remaining" value={remaining} />
          </ul>
        </div>
        <p className="m-0 text-[15px] leading-[1.55] text-ink-2">
          Expected graduation: <strong className="text-ink">{credits.graduationTerm}</strong>, at about {credits.creditsPerSemester} credits a
          semester.
        </p>
      </Card>

      <Card aria-labelledby="rq-h" style={{ "--i": 1 } as CSSProperties} className="col-span-7 flex flex-col gap-[22px] p-7 narrow:col-span-1 narrow:p-5 print:break-inside-avoid">
        <CardTitle id="rq-h">By requirement</CardTitle>
        <div className="flex flex-col gap-[22px]">
          {credits.byRequirement.map((r, i) => (
            <div key={r.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-2">
              <span className="text-[15px] font-semibold">{r.label}</span>
              <span className="mono text-[14px] tabular-nums">
                {r.completed} / {r.required}
              </span>
              <div
                className="col-span-full flex h-2 overflow-hidden rounded-[5px] bg-track"
                role="img"
                aria-label={`${r.label}: ${r.completed} of ${r.required} credits${r.inProgress ? `, ${r.inProgress} in progress` : ""}`}
              >
                {r.completed > 0 && (
                  <div className="grow-x h-full bg-ink" style={{ "--d": i, width: `${(r.completed / r.required) * 100}%` } as CSSProperties} />
                )}
                {r.inProgress > 0 && (
                  <div className="grow-x h-full bg-accent" style={{ "--d": i + 3, width: `${(r.inProgress / r.required) * 100}%` } as CSSProperties} />
                )}
              </div>
              {r.completed === 0 && r.inProgress === 0 && <Hint className="col-span-full">None taken yet.</Hint>}
            </div>
          ))}
        </div>
      </Card>

      <Card aria-labelledby="sm-h" style={{ "--i": 2 } as CSSProperties} className="col-span-7 flex flex-col gap-[18px] p-7 narrow:col-span-1 narrow:p-5 print:break-inside-avoid">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle id="sm-h">Credits by semester</CardTitle>
          <div className="flex gap-[18px] text-[13px] text-ink-2">
            <span className="inline-flex items-center gap-2">
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                <rect width="10" height="10" rx="2" fill="#15171C" />
              </svg>
              Earned
            </span>
            <span className="inline-flex items-center gap-2">
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                <rect x="1" y="1" width="8" height="8" rx="2" fill="#E8ECFD" stroke="#2440D6" strokeWidth="2" />
              </svg>
              In progress
            </span>
          </div>
        </div>
        <SemesterChart data={credits.bySemester} />
      </Card>

      <Card aria-labelledby="nx-h" style={{ "--i": 3 } as CSSProperties} className="col-span-5 flex flex-col p-7 narrow:col-span-1 narrow:p-5 print:break-inside-avoid">
        <div className="flex items-center justify-between gap-3 pb-3.5">
          <CardTitle id="nx-h">Next on your route</CardTitle>
          <Link href="/map" className="text-[14px] font-semibold no-underline print:hidden">
            All remaining modules
          </Link>
        </div>
        <ul className="m-0 list-none p-0">
          {route.map((m) => (
            <li key={m.code} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-hairline py-3.5 last:pb-0">
              <span className="flex min-w-0 flex-col gap-0.5">
                <Code className="text-[13px]">{m.code}</Code>
                <span className="text-[14px]">{m.title}</span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <Badge variant={m.state === "ready" ? "ready" : "locked"}>{m.state === "ready" ? "Ready" : "Locked"}</Badge>
                {m.term && <Hint>{m.term}</Hint>}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Figure({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <li className="flex flex-col gap-0.5">
      <span className="flex items-center gap-2 text-ink-2">
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          <rect width="10" height="10" rx="2" fill={color} />
        </svg>
        {label}
      </span>
      <span className="text-[22px] font-semibold tabular-nums">{value}</span>
    </li>
  );
}

/** 220px ring: ink arc for completed, accent for in progress (drawn after a delay), grey track. */
function ProgressRing({ credits, remaining }: { credits: CreditSummary; remaining: number }) {
  const r = 90;
  const c = 2 * Math.PI * r;
  const done = (credits.completed / credits.required) * c;
  const doing = (credits.inProgress / credits.required) * c;
  return (
    <svg
      viewBox="0 0 220 220"
      width="220"
      height="220"
      role="img"
      aria-label={`${credits.completed} of ${credits.required} credits completed, ${credits.inProgress} in progress, ${remaining} remaining.`}
      className="block shrink-0"
    >
      <circle cx="110" cy="110" r={r} fill="none" stroke="#E6E8EB" strokeWidth="18" />
      <g transform="rotate(-90 110 110)">
        <circle className="arc" cx="110" cy="110" r={r} fill="none" stroke="#15171C" strokeWidth="18" strokeDasharray={`${done.toFixed(2)} ${c.toFixed(2)}`} />
        <circle
          className="arc"
          style={{ "--d": 560 } as CSSProperties}
          cx="110"
          cy="110"
          r={r}
          fill="none"
          stroke="#2440D6"
          strokeWidth="18"
          strokeDasharray={`${doing.toFixed(2)} ${c.toFixed(2)}`}
          strokeDashoffset={-(done + 4)}
        />
      </g>
      <text x="110" y="120" textAnchor="middle" fontFamily="var(--font-body), sans-serif" fontSize="52" fontWeight="600" letterSpacing="-1.5" fill="#15171C" className="tabular-nums">
        {credits.completed}
      </text>
      <text x="110" y="146" textAnchor="middle" fontFamily="var(--font-body), sans-serif" fontSize="14" fill="#4A4F59">
        of {credits.required} credits
      </text>
    </svg>
  );
}
