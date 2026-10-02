import { criticalPath, dependents, findLoops, moduleState } from "./graph";
import * as sample from "./sample-data";
import type { ClassMeeting, DraftItem, Module, NextStep, Section, StudentModule, Term } from "./types";

// Every screen reads through these functions. In sample mode they serve
// lib/sample-data.ts after a short delay so loading states show; the
// Drizzle/Postgres versions replace the bodies, not the signatures.

const wait = () => new Promise((r) => setTimeout(r, sample.SAMPLE_LATENCY_MS));

// Kept in memory so admin edits show up until the dev server restarts.
let catalogue: Module[] = sample.MODULES.map((m) => ({ ...m, prerequisites: [...m.prerequisites] }));

/* ---------------------------------------------------------------- student */

function studentModules(): StudentModule[] {
  const completed = new Set(sample.COMPLETED);
  const enrolled = new Set(sample.ENROLLED);
  return catalogue.map((m) => ({ ...m, state: moduleState(m, completed, enrolled) }));
}

/** The student's programme with a state for each module, in map order. */
export async function getStudentModules(): Promise<StudentModule[]> {
  await wait();
  return studentModules();
}

/** Longest remaining prerequisite chain (Kahn's algorithm plus a longest-path pass). */
export async function getCriticalPath(): Promise<string[]> {
  const modules = studentModules();
  const path = criticalPath(modules, new Map(modules.map((m) => [m.code, m.state])));
  return modules.filter((m) => path.has(m.code)).map((m) => m.code);
}

/** Semester-by-semester plan from now to graduation. */
export async function getPlan(): Promise<Term[]> {
  return sample.PLAN;
}

export async function getCreditSummary() {
  await wait();
  return sample.CREDITS;
}

export async function getRegistrationWindow() {
  return sample.REGISTRATION;
}

export async function getRegistrationDraft(): Promise<DraftItem[]> {
  return sample.REGISTRATION_DRAFT;
}

export async function getSections(): Promise<Record<string, Section[]>> {
  return sample.SECTIONS;
}

/** Monday to Friday of the current week, with the student's classes. */
export async function getWeek() {
  const today = new Date(`${sample.SAMPLE_TODAY}T12:00:00Z`);
  const weekday = today.getUTCDay() || 7;
  const monday = new Date(today);
  monday.setUTCDate(today.getUTCDate() - (weekday - 1));
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dayMonth = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;

  const days = [1, 2, 3, 4, 5].map((n) => {
    const d = new Date(monday);
    d.setUTCDate(monday.getUTCDate() + n - 1);
    return {
      label: `${DAYS[d.getUTCDay()]} ${d.getUTCDate()}`,
      isToday: n === weekday,
      classes: sample.TIMETABLE.filter((c) => c.day === n) as ClassMeeting[],
    };
  });
  const friday = new Date(monday);
  friday.setUTCDate(monday.getUTCDate() + 4);
  return {
    range: `${dayMonth(monday)} to ${dayMonth(friday)}`,
    days,
  };
}

export async function getNextSteps(): Promise<NextStep[]> {
  const modules = studentModules();
  const ready = modules.filter((m) => m.state === "ready");
  const reg = sample.REGISTRATION;
  const electives = sample.CREDITS.byRequirement.find((r) => r.label === "Electives");
  // The in-progress module that the most later modules depend on.
  const keystone = modules
    .filter((m) => m.state === "enrolled")
    .map((m) => ({ m, opens: dependents(modules, m.code).sort((a, b) => a.code.localeCompare(b.code)) }))
    .sort((a, b) => b.opens.length - a.opens.length)[0];

  const steps: NextStep[] = [];
  if (ready.length) {
    steps.push({
      title: `Register for ${reg.term}`,
      body: `${joinAnd(ready.map((m) => m.code))} ${ready.length === 1 ? "is" : "are"} ready. Registration closes ${reg.closes}.`,
      action: { label: "Register", href: "/register", primary: true },
    });
  }
  if (electives && electives.completed < electives.required) {
    steps.push({
      title: "Pick an elective",
      body: `${electives.completed} of ${electives.required} elective credits so far. ${reg.term} has room for one.`,
      action: { label: "Browse electives", href: "/register" },
    });
  }
  if (keystone?.opens.length) {
    const titles = keystone.opens.map((m) => m.title);
    steps.push({
      title: `Pass ${keystone.m.code} this semester`,
      body: `${joinAnd(titles)} ${titles.length > 1 ? "both depend" : "depends"} on it.`,
      action: { label: "See it on the map", href: `/map?module=${keystone.m.code}` },
    });
  }
  steps.push({ title: `${sample.LAST_REGISTRATION_CONFIRMED} registration confirmed`, done: true });
  return steps;
}

/**
 * Checks a registration against the rules, then saves it. Each module must
 * be ready, have a section, and the total must stay within the credit limit.
 */
export async function saveRegistration(items: DraftItem[]) {
  const modules = studentModules();
  const byCode = new Map(modules.map((m) => [m.code, m]));
  const errors: { code?: string; message: string }[] = [];
  for (const item of items) {
    const m = byCode.get(item.code);
    if (!m) errors.push({ code: item.code, message: `${item.code} isn't in your programme.` });
    else if (m.state !== "ready") errors.push({ code: item.code, message: `${item.code} isn't open to you yet.` });
    else if (!item.section) errors.push({ code: item.code, message: `Choose a section for ${item.code}.` });
  }
  const credits = items.reduce((sum, i) => sum + (byCode.get(i.code)?.credits ?? 0), 0);
  if (credits > sample.REGISTRATION.maxCredits) {
    errors.push({ message: `That's ${credits} credits. The limit is ${sample.REGISTRATION.maxCredits} a semester.` });
  }
  if (errors.length) return { ok: false as const, errors };
  sample.REGISTRATION_DRAFT.splice(0, sample.REGISTRATION_DRAFT.length, ...items);
  return { ok: true as const };
}

/* ------------------------------------------------------------------ admin */

export async function listModules(): Promise<Module[]> {
  await wait();
  return catalogue;
}

/** Codes and titles for the Ctrl K search; no delay so the header never waits. */
export async function getSearchIndex(): Promise<Pick<Module, "code" | "title">[]> {
  return catalogue.map(({ code, title }) => ({ code, title }));
}

export async function saveModule(input: Pick<Module, "code" | "title" | "credits" | "year" | "prerequisites">) {
  const loops = findLoops(catalogue, input.code, input.prerequisites);
  if (loops.length) return { ok: false as const, loops };
  const existing = catalogue.find((m) => m.code === input.code);
  const saved: Module = { category: "core", offered: "Fall and Spring", ...existing, ...input };
  catalogue = existing ? catalogue.map((m) => (m.code === input.code ? saved : m)) : [...catalogue, saved];
  return { ok: true as const };
}

/* ---------------------------------------------------------------- helpers */

function joinAnd(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

/** The programme an admin manages. One programme in sample mode. */
export async function getManagedProgramme() {
  return "BSc Software Engineering";
}
