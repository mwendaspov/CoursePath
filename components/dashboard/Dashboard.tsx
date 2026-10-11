import Link from "next/link";
import type { CSSProperties } from "react";
import { Loaded } from "@/components/app/LoadStatus";
import { ArrowRightIcon, CheckCircleIcon, CircleIcon, FlagIcon, LockIcon, PlusIcon } from "@/components/app/icons";
import { Card, CardTitle, Code, Hint } from "@/components/app/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCreditSummary, getMapModules, getNextSteps, getPlan, getRegistrationWindow, getStudentModules, getWeek } from "@/lib/data";
import type { StudentModule, Term } from "@/lib/types";
import { cn, formatCode } from "@/lib/utils";

export function loadDashboard() {
  return Promise.all([getStudentModules(), getCreditSummary(), getPlan(), getWeek(), getNextSteps(), getRegistrationWindow(), getMapModules()]).then(
    ([modules, credits, plan, week, steps, registration, planModules]) => ({ modules, credits, plan, week, steps, registration, planModules }),
  );
}

type DashboardData = Awaited<ReturnType<typeof loadDashboard>>;

export async function DashboardSub({ data }: { data: Promise<DashboardData> }) {
  const { registration, credits } = await data;
  return (
    <p className="m-0 text-[16px] leading-[1.5] text-ink-2">
      {credits.classLevel}.{" "}
      {registration.open ? `${registration.term} registration is open.` : `${registration.term} registration isn't open yet.`} Here&apos;s
      where your degree stands.
    </p>
  );
}

export async function DashboardContent({ data }: { data: Promise<DashboardData> }) {
  const { modules, credits, plan, week, steps, registration, planModules } = await data;
  const ready = modules.filter((m) => m.state === "ready");
  const pct = (n: number) => `${((n / credits.required) * 100).toFixed(1)}%`;
  const toGo = credits.required - credits.completed - credits.inProgress;

  return (
    <div className="swap grid grid-cols-12 gap-5 narrow:grid-cols-1 narrow:gap-4">
      <Loaded id="dashboard" />

      {/* Status */}
      <Card
        aria-labelledby="st-h"
        style={{ "--i": 0 } as CSSProperties}
        className="col-span-12 grid grid-cols-[minmax(0,1fr)_300px] items-center gap-10 px-8 py-7 narrow:col-span-1 narrow:grid-cols-1 narrow:gap-6 narrow:p-5"
      >
        <div className="flex flex-col gap-4">
          <h2 id="st-h" className="m-0 text-[26px] leading-[1.2] font-semibold tracking-[-0.015em] narrow:text-[22px]">
            You&apos;re on course to graduate in {credits.graduationTerm}.
          </h2>
          <div
            role="img"
            aria-label={`${credits.completed} of ${credits.required} credits completed, ${credits.inProgress} in progress, ${toGo} to go`}
            className="flex h-3 overflow-hidden rounded-[6px] bg-track"
          >
            <div className="grow-x h-full bg-ink" style={{ "--d": 0, width: pct(credits.completed) } as CSSProperties} />
            <div className="grow-x ml-[3px] h-full bg-accent" style={{ "--d": 5, width: pct(credits.inProgress) } as CSSProperties} />
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-ink-2">
            <Legend color="var(--ink)">
              <strong className="text-ink tabular-nums">{credits.completed}</strong> credits completed
            </Legend>
            <Legend color="var(--accent)">
              <strong className="text-ink tabular-nums">{credits.inProgress}</strong> in progress
            </Legend>
            <Legend color="var(--track)">
              <strong className="text-ink tabular-nums">{toGo}</strong> to go
            </Legend>
            <span className="ml-auto narrow:ml-0">{credits.required} required</span>
          </div>
        </div>
        <div className="flex flex-col gap-1.5 border-l border-hairline pl-8 narrow:border-t narrow:border-l-0 narrow:pt-5 narrow:pl-0">
          <span className="text-[14px] text-hint">{registration.term} registration</span>
          <span className="text-[22px] font-semibold tracking-[-0.01em]">
            {registration.open ? `Open until ${registration.closes}` : registration.opens ? `Opens ${registration.opens}` : "Not scheduled yet"}
          </span>
          <span className="text-[14px] text-ink-2">
            {ready.length} module{ready.length === 1 ? "" : "s"} ready to add
          </span>
        </div>
      </Card>

      {/* The plan's modules include a placeholder for each unfilled language or elective slot. */}
      <SemesterPlan plan={plan} modules={planModules} />
      <NextSteps steps={steps} />

      {/* This week */}
      <Card
        aria-labelledby="wk-h"
        style={{ "--i": 3 } as CSSProperties}
        className="col-span-12 flex flex-col gap-4 px-7 py-6 narrow:col-span-1 narrow:p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <CardTitle id="wk-h">This week</CardTitle>
          <span className="text-[14px] text-hint">{week.range}</span>
        </div>
        <div className="grid grid-cols-5 gap-4 narrow:grid-cols-1 narrow:gap-3">
          {week.days.map((day) => (
            <div key={day.label} className="flex flex-col gap-2">
              <span className={cn("text-[13px] font-semibold", day.isToday ? "text-accent-ink" : "text-hint")}>
                {day.label}
                {day.isToday && ", today"}
              </span>
              {day.classes.length ? (
                day.classes.map((c) => (
                  <div key={c.code + c.start} className="flex flex-col gap-0.5 rounded-[10px] bg-muted-fill px-3 py-2.5">
                    <span className="mono text-[12px] text-ink-2 tabular-nums">
                      {c.start} to {c.end}
                    </span>
                    <span className="text-[14px] font-semibold">{c.title}</span>
                  </div>
                ))
              ) : (
                <div className="flex min-h-[58px] items-center rounded-[10px] px-3 text-[14px] text-hint shadow-[inset_0_0_0_1.5px_var(--edge)]">
                  {day.isToday ? "No classes today" : "No classes"}
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function Legend({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
        <rect width="10" height="10" rx="2" fill={color} />
      </svg>
      {children}
    </span>
  );
}

/* --------------------------------------------------------- semester plan */

function SemesterPlan({ plan: route, modules }: { plan: Term[]; modules: StudentModule[] }) {
  // The card has room for four terms; the full plan is on the map and the credit report.
  const plan = route.slice(0, 4);
  const byCode = new Map(modules.map((m) => [m.code, m]));
  const completed = new Set(modules.filter((m) => m.state === "completed").map((m) => m.code));

  return (
    <Card
      aria-labelledby="pl-h"
      style={{ "--i": 1 } as CSSProperties}
      className="col-span-8 flex flex-col gap-[22px] p-7 narrow:col-span-1 narrow:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle id="pl-h">Your semester plan</CardTitle>
        <div className="flex items-center gap-4">
          <Button asChild variant="ghost" size="sm">
            <Link href="/map?view=critical">Try a what-if</Link>
          </Button>
          <Link href="/map" className="text-[14px] font-semibold no-underline">
            Open full map
          </Link>
        </div>
      </div>

      <div className="relative grid grid-cols-4 narrow:grid-cols-1 narrow:gap-4">
        {/* Route line: ink up to now, accent up to next, grey after. */}
        <svg aria-hidden="true" width="100%" height="14" className="absolute top-0 left-0 overflow-visible narrow:hidden">
          <line x1="0" x2="100%" y1="7" y2="7" stroke="var(--edge)" strokeWidth="2" />
          <line x1="0" x2="12.5%" y1="7" y2="7" stroke="var(--ink)" strokeWidth="2" />
          <line x1="12.5%" x2="37.5%" y1="7" y2="7" stroke="var(--accent)" strokeWidth="2" />
        </svg>
        {plan.map((term, i) => {
          const credits = term.codes.reduce((s, c) => s + (byCode.get(c)?.credits ?? 0), 0);
          const sub =
            term.when === "now"
              ? `Now, ${credits} credits`
              : term.graduation
                ? `Graduation, ${credits} credits`
                : term.when === "next"
                  ? `Next, ${credits} credits planned`
                  : `${credits} credits planned`;
          return (
            <div
              key={term.name}
              className={cn(
                "relative flex min-w-0 flex-col px-[18px] narrow:px-0",
                i === 0 ? "pl-0" : "border-l border-hairline narrow:border-t narrow:border-l-0 narrow:pt-4",
                i === plan.length - 1 && "pr-0",
              )}
            >
              <TermNode when={term.when} />
              <h3 className="mt-3 mb-0.5 flex items-center gap-1.5 text-[15px] font-semibold">
                {term.name}
                {term.graduation && (
                  <span className="flex text-accent" title="Graduation">
                    <FlagIcon size={15} />
                  </span>
                )}
              </h3>
              <Hint className="mb-3.5">{sub}</Hint>
              {term.codes.map((code) => {
                const m = byCode.get(code);
                if (!m) return null;
                const missing = m.prerequisites.filter((p) => !completed.has(p));
                return (
                  <div key={code} className="flex flex-col gap-0.5 border-t border-hairline py-3">
                    <span className="flex items-center gap-2">
                      <Code className={cn("text-[13px]", m.state === "ready" && "text-accent-ink", m.state === "locked" && "text-ink-2")}>
                        {m.pool ? "Choose one" : code}
                      </Code>
                      {m.state === "enrolled" && (
                        <Badge variant="enrolled" size="sm">
                          In progress
                        </Badge>
                      )}
                      {m.state === "ready" && (
                        <Badge variant="ready" size="sm">
                          Ready
                        </Badge>
                      )}
                      {m.state === "locked" && (
                        <span className="flex text-ink-3" title="Locked">
                          <LockIcon size={13} />
                          <span className="sr-only">Locked</span>
                        </span>
                      )}
                    </span>
                    <span className="text-[13px] text-ink-2">{m.shortTitle ?? m.title}</span>
                    {m.state === "locked" && (m.needs || missing.length > 0) && (
                      <Hint className="text-[12px]">{m.needs ?? `Needs ${missing.map(formatCode).join(", ")}`}</Hint>
                    )}
                  </div>
                );
              })}
              {term.when !== "now" && (
                <div className="border-t border-hairline pt-3">
                  <Link
                    href="/register"
                    className="flex h-10 w-full items-center gap-2 rounded-[12px] border-[1.5px] border-dashed border-field px-3 text-[13px] font-semibold whitespace-nowrap text-ink-2 no-underline [transition:border-color_200ms_ease,color_200ms_ease] hover-fine:border-accent hover-fine:text-accent-ink"
                  >
                    <PlusIcon size={16} />
                    Add elective
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <Hint className="text-[13px]">This is a plan. Nothing is registered until you confirm it on the Register page.</Hint>
    </Card>
  );
}

function TermNode({ when }: { when: Term["when"] }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="relative block rounded-full bg-white">
      {when === "now" && (
        <>
          <circle cx="7" cy="7" r="5.5" fill="#FFFFFF" stroke="var(--ink)" strokeWidth="2.5" />
          <circle cx="7" cy="7" r="2" fill="var(--ink)" />
        </>
      )}
      {when === "next" && <circle cx="7" cy="7" r="5.5" fill="#FFFFFF" stroke="var(--accent)" strokeWidth="3" />}
      {when === "later" && <circle cx="7" cy="7" r="5.5" fill="#FFFFFF" stroke="var(--node-grey)" strokeWidth="2.5" />}
    </svg>
  );
}

/* ------------------------------------------------------------ next steps */

function NextSteps({ steps }: { steps: Awaited<ReturnType<typeof getNextSteps>> }) {
  return (
    <Card
      aria-labelledby="nx-h"
      style={{ "--i": 2 } as CSSProperties}
      className="col-span-4 flex flex-col p-7 narrow:col-span-1 narrow:p-5"
    >
      <CardTitle id="nx-h" className="pb-3.5">
        Next steps
      </CardTitle>
      <ol className="m-0 list-none p-0">
        {steps.map((step, i) =>
          step.done ? (
            <li key={step.title} className="grid grid-cols-[22px_minmax(0,1fr)] gap-3 border-t border-hairline pt-4 text-hint">
              <span className="flex pt-px text-success">
                <CheckCircleIcon size={20} />
              </span>
              <span className="text-[14px] line-through decoration-node-grey">
                {step.title}
                <span className="sr-only"> (done)</span>
              </span>
            </li>
          ) : (
            <li key={step.title} className="grid grid-cols-[22px_minmax(0,1fr)] gap-3 border-t border-hairline py-4">
              <span className={cn("flex pt-px", i === 0 ? "text-accent" : "text-node-grey")}>
                <CircleIcon size={20} />
              </span>
              <div className="flex flex-col items-start gap-1">
                <span className="text-[15px] font-semibold">{step.title}</span>
                {step.body && <span className="text-[14px] leading-[1.5] text-ink-2">{step.body}</span>}
                {step.action &&
                  (step.action.primary ? (
                    <Button asChild size="sm" className="mt-2">
                      <Link href={step.action.href}>
                        {step.action.label} <ArrowRightIcon size={16} />
                      </Link>
                    </Button>
                  ) : (
                    <Link href={step.action.href} className="mt-0.5 text-[14px] font-semibold no-underline">
                      {step.action.label}
                    </Link>
                  ))}
              </div>
            </li>
          ),
        )}
      </ol>
    </Card>
  );
}
