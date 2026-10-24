import "server-only";
import { and, asc, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "./db";
import * as q from "./db/queries";
import * as s from "./db/schema";
import { requireStudent } from "./auth";
import { criticalPath, dependents, findLoops } from "./graph";
import type {
  AdminPrerequisite,
  AdminSection,
  AdminStudent,
  AdminStudentDetail,
  AdminTerm,
  Category,
  ClassMeeting,
  CreditSummary,
  DepartmentReport,
  DraftItem,
  Module,
  ModuleState,
  NextStep,
  OnboardingOptions,
  Refusal,
  RegistrationWindow,
  Section,
  StudentModule,
  Term,
} from "./types";
import { formatCode } from "./utils";

// Every screen reads through these functions. They read Postgres through
// lib/db/queries.ts and reshape the rows into what the components already
// take, so the components stay as they were. Server-only.

/** Credits a term in the projected plan; the report quotes it as the pace. */
const PLAN_PACE = 15;
const TIME_ZONE = "Africa/Nairobi";

/* ---------------------------------------------------------- who and when */

/**
 * The signed-in student's user ID, which keys their rows in `students`. Signed-out
 * visitors go to sign-in, and a student who hasn't finished /welcome goes there.
 */
const currentStudentId = cache(async () => (await requireStudent()).id);

/** Today in Nairobi as YYYY-MM-DD, the same shape Postgres dates come back in. */
function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** "15 Jan" */
function dayMonth(iso: string) {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

type Season = s.Season;
const SEASONS: Season[] = ["spring", "summer", "fall"]; // calendar order within a year

const termName = (t: { season: Season; year: number }) => `${t.season[0].toUpperCase()}${t.season.slice(1)} ${t.year}`;

/**
 * The term a date falls in, by month: Spring January–April, Summer May–August,
 * Fall September–December. Only used to name future terms in the projected
 * plan when the admin hasn't entered them yet; never stored.
 */
function seasonOf(iso: string): { season: Season; year: number } {
  const month = Number(iso.slice(5, 7));
  return { season: month <= 4 ? "spring" : month <= 8 ? "summer" : "fall", year: Number(iso.slice(0, 4)) };
}

function nextSeason(t: { season: Season; year: number }) {
  const i = SEASONS.indexOf(t.season);
  return i === SEASONS.length - 1 ? { season: SEASONS[0], year: t.year + 1 } : { season: SEASONS[i + 1], year: t.year };
}

/* ------------------------------------------------- shared reads (cached) */

// React's cache() shares each read across every function that runs in the same request.

const allTerms = cache(() => db.select().from(s.terms).orderBy(asc(s.terms.startsOn)));

const currentTerm = cache(async () => {
  const d = today();
  return (await allTerms()).find((t) => t.startsOn <= d && d <= t.endsOn) ?? null;
});

/** The term whose registration is open today, or else the next one to open. */
const registrationTerm = cache(async () => {
  const d = today();
  const terms = await allTerms();
  return terms.find((t) => t.registrationOpensOn <= d && d <= t.registrationClosesOn) ?? terms.find((t) => t.registrationOpensOn > d) ?? null;
});

const studentProgramme = cache(async (studentId: string) => {
  const [row] = await db
    .select({ id: s.programmes.id, name: s.programmes.name })
    .from(s.students)
    .innerJoin(s.programmes, eq(s.programmes.id, s.students.programmeId))
    .where(eq(s.students.userId, studentId));
  if (!row) throw new Error(`No student profile for user ${studentId}.`);
  return row;
});

/** The programme an admin manages. The catalogue holds one programme (SWE UG23). */
const managedProgramme = cache(async () => {
  const [row] = await db.select({ id: s.programmes.id, name: s.programmes.name }).from(s.programmes).orderBy(asc(s.programmes.id)).limit(1);
  return row;
});

const programmeGraph = cache((programmeId: number) => q.getProgrammeGraph(programmeId));
const creditSummary = cache((studentId: string) => q.getCreditSummary(studentId));

/** "Spring 2027 and Summer 2027" for each module with a section in a term that hasn't ended. */
const offeredTerms = cache(async () => {
  const rows = await db
    .selectDistinct({ code: s.modules.code, season: s.terms.season, year: s.terms.year, startsOn: s.terms.startsOn })
    .from(s.sections)
    .innerJoin(s.terms, eq(s.terms.id, s.sections.termId))
    .innerJoin(s.modules, eq(s.modules.id, s.sections.moduleId))
    .where(gte(s.terms.endsOn, today()))
    .orderBy(asc(s.terms.startsOn));
  const names = new Map<string, string[]>();
  for (const r of rows) names.set(r.code, [...(names.get(r.code) ?? []), termName(r)]);
  return new Map([...names].map(([code, list]) => [code, joinAnd(list)]));
});

/** Units a module's class-standing rule needs (Senior standing = 90). */
const standingUnits = cache(async () => {
  const rows = await db
    .select({ code: s.modules.code, units: s.classLevels.minUnits })
    .from(s.modules)
    .innerJoin(s.classLevels, eq(s.classLevels.id, s.modules.minClassLevelId));
  return new Map(rows.map((r) => [r.code, r.units]));
});

const plannedCodes = cache(async (studentId: string) => {
  const rows = await db
    .select({ code: s.modules.code })
    .from(s.plannedModules)
    .innerJoin(s.modules, eq(s.modules.id, s.plannedModules.moduleId))
    .where(eq(s.plannedModules.studentId, studentId));
  return new Set(rows.map((r) => r.code));
});

/** Registrations without a grade yet, with their term. */
const openEnrollments = cache((studentId: string) =>
  db
    .select({ code: s.modules.code, season: s.terms.season, year: s.terms.year, startsOn: s.terms.startsOn })
    .from(s.enrollments)
    .innerJoin(s.sections, eq(s.sections.id, s.enrollments.sectionId))
    .innerJoin(s.terms, eq(s.terms.id, s.sections.termId))
    .innerJoin(s.modules, eq(s.modules.id, s.sections.moduleId))
    .where(and(eq(s.enrollments.studentId, studentId), eq(s.enrollments.status, "registered"), isNull(s.enrollments.grade))),
);

/* ---------------------------------------------------------------- student */

/** A module as the components see it, plus what ordering and pools need. */
type Row = StudentModule & { isRequired: boolean; semester: number; depth: number };

const UI_STATE: Record<q.ModuleState, ModuleState> = {
  completed: "completed",
  in_progress: "enrolled",
  registered: "enrolled",
  ready: "ready",
  locked: "locked",
};

/** Map order: year columns, then the form's semester, then depth in the prerequisite graph. */
const mapOrder = (a: Row, b: Row) => a.year - b.year || a.semester - b.semester || a.depth - b.depth || a.code.localeCompare(b.code);

const toStudentModule = (m: Row): StudentModule => ({
  code: m.code,
  title: m.title,
  shortTitle: m.shortTitle,
  credits: m.credits,
  year: m.year,
  semester: m.semester,
  category: m.category,
  prerequisites: m.prerequisites,
  offered: m.offered,
  state: m.state,
  needs: m.needs,
  reasons: m.reasons,
  pool: m.pool,
});

/** Every module in the student's programme, required and pool options alike. */
const programmeModules = cache(async (): Promise<Row[]> => {
  const studentId = await currentStudentId();
  const programme = await studentProgramme(studentId);
  const [rows, graph, offered] = await Promise.all([q.getStudentModules(studentId), programmeGraph(programme.id), offeredTerms()]);
  const nodes = new Map(graph.nodes.map((n) => [n.code, n]));
  return rows.map((r) => {
    const state = UI_STATE[r.state];
    return {
      code: r.code,
      title: r.title,
      shortTitle: shorten(r.title),
      credits: r.credits,
      year: r.year as Module["year"],
      category: r.category as Category,
      prerequisites: nodes.get(r.code)?.prerequisites ?? [],
      offered: offered.get(r.code) ?? "Not scheduled yet",
      state,
      needs: state === "locked" ? (r.blockers[0]?.message ?? null) : null,
      reasons: state === "locked" ? r.blockers.map((b) => b.message) : undefined,
      isRequired: r.isRequired,
      semester: r.semester,
      depth: nodes.get(r.code)?.depth ?? 1,
    };
  });
});

/** A pool module (language, elective) counts as chosen once it's passed, registered or planned. */
const isChosen = (m: Row, planned: Set<string>) => m.state === "completed" || m.state === "enrolled" || planned.has(m.code);

/** The student's route: required modules plus the pool modules they've chosen. */
const route = cache(async () => {
  const [modules, planned] = await Promise.all([programmeModules(), plannedCodes(await currentStudentId())]);
  return modules.filter((m) => m.isRequired || isChosen(m, planned));
});

const SLOT_NAMES: Partial<Record<Category, string>> = {
  foreign_language: "Foreign language",
  gen_ed_electives: "General education elective",
  swe_electives: "SWE elective",
};
const NUMERALS = ["I", "II", "III", "IV", "V", "VI"];

/**
 * One placeholder per pool slot the student hasn't filled ("Foreign language II").
 * Slots per category = credits the category needs beyond its required modules,
 * divided by a pool module's credits. Each slot sits where the form places its pool.
 */
const poolSlots = cache(async (): Promise<Row[]> => {
  const studentId = await currentStudentId();
  const [modules, planned, summary] = await Promise.all([programmeModules(), plannedCodes(studentId), creditSummary(studentId)]);
  const slots: Row[] = [];
  for (const category of summary.categories) {
    const code = category.code as Category;
    const pool = modules.filter((m) => m.category === code && !m.isRequired);
    if (!pool.length) continue;
    const fixed = modules.filter((m) => m.category === code && m.isRequired).reduce((n, m) => n + m.credits, 0);
    const total = Math.round((category.required - fixed) / pool[0].credits);
    const open = pool.filter((m) => !isChosen(m, planned));
    const positions = [...new Map(pool.map((m) => [`${m.year}-${m.semester}`, m])).values()].sort(mapOrder);
    const name = SLOT_NAMES[code] ?? category.name;
    for (let i = pool.length - open.length; i < total; i++) {
      const at = positions[Math.min(i, positions.length - 1)];
      slots.push({
        code: `${code}-${i + 1}`,
        title: total > 1 ? `${name} ${NUMERALS[i]}` : name,
        credits: pool[0].credits,
        year: at.year,
        category: code,
        prerequisites: [],
        offered: "Depends on the module you choose",
        state: open.some((m) => m.state === "ready") ? "ready" : "locked",
        needs: null,
        pool: open.map(({ code, title }) => ({ code, title })),
        isRequired: false,
        semester: at.semester,
        depth: 1,
      });
    }
  }
  return slots;
});

/** The student's route with a state for each module: required modules and chosen pool modules. */
export async function getStudentModules(): Promise<StudentModule[]> {
  return (await route()).map(toStudentModule);
}

/** The map: the route plus one placeholder pill per unchosen pool slot, in map order. */
export async function getMapModules(): Promise<StudentModule[]> {
  const [modules, slots] = await Promise.all([route(), poolSlots()]);
  return [...modules, ...slots].sort(mapOrder).map(toStudentModule);
}

/** Everything the student could register for, pool options included. */
export async function getRegistrationModules(): Promise<StudentModule[]> {
  return (await programmeModules()).map(toStudentModule);
}

/** The student's longest remaining prerequisite chain over the map (Kahn's algorithm plus a longest-path pass). */
export async function getCriticalPath(): Promise<string[]> {
  const modules = await getMapModules();
  const path = criticalPath(modules, new Map(modules.map((m) => [m.code, m.state])));
  return modules.filter((m) => path.has(m.code)).map((m) => m.code);
}

/** A module's whole prerequisite chain (recursive CTE), deepest first. Feeds the map's "Needs" list. */
export async function getPrerequisiteChain(code: string) {
  const rows = await q.getPrerequisiteChain(code);
  return rows.map(({ code, title, depth, minGrade }) => ({ code, title, depth, minGrade }));
}

/**
 * Projects the terms from now to graduation. Modules already registered stay in
 * their term. The rest fill later terms at up to PLAN_PACE credits, in map order,
 * once their prerequisites are done and the student has the class standing.
 * Nothing here is stored: it's worked out on every request.
 */
const projection = cache(async () => {
  const studentId = await currentStudentId();
  const [modules, slots, enrolled, levels, summary, current] = await Promise.all([
    route(),
    poolSlots(),
    openEnrollments(studentId),
    standingUnits(),
    creditSummary(studentId),
    currentTerm(),
  ]);
  const d = today();
  const now = current ?? seasonOf(d);
  const credits = new Map([...modules, ...slots].map((m) => [m.code, m.credits]));
  const onRoute = new Set(credits.keys());

  const nowCodes = enrolled.filter((e) => e.startsOn <= d).map((e) => e.code);
  const future = enrolled.filter((e) => e.startsOn > d);
  const done = new Set(modules.filter((m) => m.state === "completed").map((m) => m.code));
  nowCodes.forEach((c) => done.add(c));
  let units = summary.unitsCompleted + nowCodes.reduce((n, c) => n + (credits.get(c) ?? 0), 0);

  const remaining = [...modules, ...slots].filter((m) => m.state === "ready" || m.state === "locked").sort(mapOrder);
  const terms: Term[] = nowCodes.length ? [{ name: termName(now), when: "now", codes: nowCodes }] : [];

  let term = nextSeason(now);
  for (let guard = 0; guard < 40 && (remaining.length || future.length); guard++) {
    const name = termName(term);
    const codes = future.filter((e) => termName(e) === name).map((e) => e.code);
    future.splice(0, future.length, ...future.filter((e) => termName(e) !== name));
    let load = codes.reduce((n, c) => n + (credits.get(c) ?? 0), 0);
    for (const m of [...remaining]) {
      if (load + m.credits > PLAN_PACE) continue;
      if (!m.prerequisites.every((p) => done.has(p) || !onRoute.has(p))) continue;
      if ((levels.get(m.code) ?? 0) > units) continue;
      codes.push(m.code);
      load += m.credits;
      remaining.splice(remaining.indexOf(m), 1);
    }
    if (!codes.length && !future.length) break; // nothing more can be placed
    codes.forEach((c) => done.add(c));
    units += load;
    if (codes.length) terms.push({ name, when: terms.length === 0 || terms.at(-1)!.when === "now" ? "next" : "later", codes });
    term = nextSeason(term);
  }
  if (terms.length) terms[terms.length - 1].graduation = true;
  return { terms, graduationTerm: terms.at(-1)?.name ?? termName(now) };
});

/** Semester-by-semester plan from now to graduation. */
export async function getPlan(): Promise<Term[]> {
  return (await projection()).terms;
}

export async function getCreditSummary(): Promise<CreditSummary> {
  const studentId = await currentStudentId();
  const [summary, byTerm, plan] = await Promise.all([creditSummary(studentId), q.getCreditsByTerm(studentId), projection()]);
  const [y, m, d] = today().split("-").map(Number);
  return {
    completed: summary.completed,
    inProgress: summary.inProgress,
    required: summary.required,
    byRequirement: summary.categories.map((c) => ({ label: c.name, completed: c.earned, inProgress: c.inProgress, required: c.required })),
    bySemester: byTerm.map((t) => ({ term: t.label, credits: t.credits, inProgress: t.inProgress || undefined })),
    graduationTerm: plan.graduationTerm,
    creditsPerSemester: PLAN_PACE,
    updated: `${d} ${MONTHS[m - 1]} ${y}`,
    classLevel: summary.classLevel,
  };
}

export async function getRegistrationWindow(): Promise<RegistrationWindow> {
  const t = await registrationTerm();
  const d = today();
  if (!t) return { term: "Next term", open: false, opens: "", closes: "", maxCredits: q.MAX_TERM_CREDITS };
  return {
    term: termName(t),
    open: t.registrationOpensOn <= d && d <= t.registrationClosesOn,
    opens: dayMonth(t.registrationOpensOn),
    closes: dayMonth(t.registrationClosesOn),
    maxCredits: q.MAX_TERM_CREDITS,
  };
}

/** Modules the student planned for the registration term, as the Register page's starting selection. */
export async function getRegistrationDraft(): Promise<DraftItem[]> {
  const t = await registrationTerm();
  if (!t) return [];
  const rows = await db
    .select({ code: s.modules.code })
    .from(s.plannedModules)
    .innerJoin(s.modules, eq(s.modules.id, s.plannedModules.moduleId))
    .where(and(eq(s.plannedModules.studentId, await currentStudentId()), eq(s.plannedModules.termId, t.id)));
  return rows.map((r) => ({ code: r.code, section: "" }));
}

/** Sections in the registration term, by module: "A: Mon and Wed, 08:30". The id is the section's database id. */
export async function getSections(): Promise<Record<string, Section[]>> {
  const t = await registrationTerm();
  if (!t) return {};
  const [rows, taken] = await Promise.all([
    db
      .select({
        id: s.sections.id,
        module: s.modules.code,
        code: s.sections.code,
        capacity: s.sections.capacity,
        weekday: s.sectionMeetings.weekday,
        startsAt: s.sectionMeetings.startsAt,
      })
      .from(s.sections)
      .innerJoin(s.modules, eq(s.modules.id, s.sections.moduleId))
      .leftJoin(s.sectionMeetings, eq(s.sectionMeetings.sectionId, s.sections.id))
      .where(eq(s.sections.termId, t.id))
      .orderBy(asc(s.modules.code), asc(s.sections.code), asc(s.sectionMeetings.weekday), asc(s.sectionMeetings.startsAt)),
    db
      .select({ id: s.enrollments.sectionId, n: sql<number>`count(*)::int` })
      .from(s.enrollments)
      .innerJoin(s.sections, eq(s.sections.id, s.enrollments.sectionId))
      .where(and(eq(s.sections.termId, t.id), eq(s.enrollments.status, "registered")))
      .groupBy(s.enrollments.sectionId),
  ]);
  const seats = new Map(taken.map((r) => [r.id, r.n]));
  const sections = new Map<number, { module: string; code: string; full: boolean; days: string[]; time: string | null }>();
  for (const r of rows) {
    const sec = sections.get(r.id) ?? { module: r.module, code: r.code, full: (seats.get(r.id) ?? 0) >= r.capacity, days: [], time: null };
    if (r.weekday) sec.days.push(DAYS[r.weekday - 1]);
    sec.time ??= r.startsAt?.slice(0, 5) ?? null;
    sections.set(r.id, sec);
  }
  const out: Record<string, Section[]> = {};
  for (const [id, sec] of sections) {
    const when = sec.days.length ? `${joinAnd(sec.days)}, ${sec.time}` : "times to be confirmed";
    (out[sec.module] ??= []).push({ id: String(id), label: `${sec.code}: ${when}${sec.full ? " (full)" : ""}` });
  }
  return out;
}

/** Monday to Friday of the current week, with the student's classes in the current term. */
export async function getWeek() {
  const d = today();
  const term = await currentTerm();
  const timetable = term ? await q.getTimetable(await currentStudentId(), term.id) : [];
  const classes: ClassMeeting[] = timetable.map((c) => ({
    code: c.code,
    title: c.title,
    day: c.weekday,
    start: c.startsAt.slice(0, 5),
    end: c.endsAt.slice(0, 5),
  }));

  const date = new Date(`${d}T12:00:00Z`);
  const weekday = date.getUTCDay() || 7;
  const monday = new Date(date);
  monday.setUTCDate(date.getUTCDate() - (weekday - 1));
  const label = (x: Date) => `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]}`;

  const days = [1, 2, 3, 4, 5].map((n) => {
    const x = new Date(monday);
    x.setUTCDate(monday.getUTCDate() + n - 1);
    return { label: `${DAYS[n - 1]} ${x.getUTCDate()}`, isToday: n === weekday, classes: classes.filter((c) => c.day === n) };
  });
  const friday = new Date(monday);
  friday.setUTCDate(monday.getUTCDate() + 4);
  return { range: `${label(monday)} to ${label(friday)}`, days };
}

export async function getNextSteps(): Promise<NextStep[]> {
  const studentId = await currentStudentId();
  const [modules, reg, summary, last] = await Promise.all([getStudentModules(), getRegistrationWindow(), creditSummary(studentId), lastRegistration(studentId)]);
  const ready = modules.filter((m) => m.state === "ready");
  const electives = summary.categories.find((c) => c.code === "swe_electives");
  // The in-progress module that the most later modules depend on.
  const keystone = modules
    .filter((m) => m.state === "enrolled")
    .map((m) => ({ m, opens: dependents(modules, m.code).sort((a, b) => a.code.localeCompare(b.code)) }))
    .sort((a, b) => b.opens.length - a.opens.length)[0];

  const steps: NextStep[] = [];
  if (reg.open && ready.length) {
    steps.push({
      title: `Register for ${reg.term}`,
      body: `${listCodes(ready.map((m) => m.code))} ${ready.length === 1 ? "is" : "are"} ready. Registration closes ${reg.closes}.`,
      action: { label: "Register", href: "/register", primary: true },
    });
  }
  if (electives && electives.earned + electives.inProgress < electives.required) {
    steps.push({
      title: "Pick an elective",
      body: `${electives.earned} of ${electives.required} software engineering elective credits so far.`,
      action: { label: "Browse electives", href: "/register" },
    });
  }
  if (keystone?.opens.length) {
    const titles = keystone.opens.map((m) => m.title);
    steps.push({
      title: `Pass ${formatCode(keystone.m.code)} this semester`,
      body: `${joinAnd(titles)} ${titles.length > 1 ? "both depend" : "depends"} on it.`,
      action: { label: "See it on the map", href: `/map?module=${keystone.m.code}` },
    });
  }
  if (last) steps.push({ title: `${last} registration confirmed`, done: true });
  return steps;
}

/** The latest term the student has registered for, if any. */
async function lastRegistration(studentId: string) {
  const [row] = await db
    .select({ season: s.terms.season, year: s.terms.year })
    .from(s.enrollments)
    .innerJoin(s.sections, eq(s.sections.id, s.enrollments.sectionId))
    .innerJoin(s.terms, eq(s.terms.id, s.sections.termId))
    .where(and(eq(s.enrollments.studentId, studentId), eq(s.enrollments.status, "registered")))
    .orderBy(desc(s.terms.startsOn))
    .limit(1);
  return row ? termName(row) : null;
}

/**
 * Registers the chosen sections in one transaction (confirmRegistration). Each
 * section must belong to its module and the registration term; the database
 * checks every other rule. A refusal comes back against the module it names.
 */
export async function saveRegistration(items: DraftItem[]) {
  const t = await registrationTerm();
  const ids = items.map((i) => Number(i.section));
  const found = ids.every(Number.isInteger)
    ? await db
        .select({ id: s.sections.id, module: s.modules.code, termId: s.sections.termId })
        .from(s.sections)
        .innerJoin(s.modules, eq(s.modules.id, s.sections.moduleId))
        .where(inArray(s.sections.id, ids))
    : [];
  const byId = new Map(found.map((x) => [x.id, x]));
  const errors = items.flatMap((item, i) => {
    const sec = byId.get(ids[i]);
    return sec && sec.module === item.code && sec.termId === t?.id ? [] : [{ code: item.code, message: `Choose a section for ${formatCode(item.code)}.` }];
  });
  if (errors.length) return { ok: false as const, errors };

  const result = await q.confirmRegistration(await currentStudentId(), ids);
  if (result.ok) return { ok: true as const };
  const named = items.find((i) => result.message.startsWith(formatCode(i.code))) ?? items.find((i) => result.message.includes(formatCode(i.code)));
  return { ok: false as const, errors: [{ code: named?.code, message: result.message }] };
}

/* ------------------------------------------------------------------ admin */

export async function listModules(): Promise<Module[]> {
  const programme = await managedProgramme();
  const [graph, offered] = await Promise.all([programmeGraph(programme.id), offeredTerms()]);
  return graph.nodes.map((n) => ({
    code: n.code,
    title: n.title,
    credits: n.credits,
    year: n.year as Module["year"],
    category: n.category as Category,
    prerequisites: n.prerequisites,
    offered: offered.get(n.code) ?? "Not scheduled yet",
  }));
}

/** Codes and titles for the Ctrl K search. */
export async function getSearchIndex(): Promise<Pick<Module, "code" | "title">[]> {
  const programme = await managedProgramme();
  return (await programmeGraph(programme.id)).nodes.map(({ code, title }) => ({ code, title }));
}

/**
 * Saves a module's title, credits, year and prerequisites. The loop check runs
 * on the whole new list first (Kahn's algorithm); each new prerequisite then
 * goes through addPrerequisite, which checks again and leaves the database
 * trigger as the backstop. A new module joins the programme as a required
 * Software engineering major module in semester 1 of its year.
 */
export async function saveModule(input: Pick<Module, "code" | "title" | "credits" | "year" | "prerequisites">) {
  const programme = await managedProgramme();
  const { nodes } = await q.getProgrammeGraph(programme.id);
  const loops = findLoops(nodes, input.code, input.prerequisites);
  if (loops.length) return { ok: false as const, loops };

  const existing = nodes.find((n) => n.code === input.code);
  const before = existing?.prerequisites ?? [];
  const removed = before.filter((p) => !input.prerequisites.includes(p));
  const added = input.prerequisites.filter((p) => !before.includes(p));

  await db.transaction(async (tx) => {
    if (existing) {
      await tx.update(s.modules).set({ title: input.title, credits: input.credits }).where(eq(s.modules.code, input.code));
      await tx
        .update(s.programmeModules)
        .set({ recommendedYear: input.year })
        .where(
          and(
            eq(s.programmeModules.programmeId, programme.id),
            eq(s.programmeModules.moduleId, sql`(SELECT id FROM modules WHERE code = ${input.code})`),
          ),
        );
    } else {
      const [m] = await tx.insert(s.modules).values({ code: input.code, title: input.title, credits: input.credits }).returning({ id: s.modules.id });
      const [major] = await tx.select({ id: s.requirementCategories.id }).from(s.requirementCategories).where(eq(s.requirementCategories.code, "major"));
      await tx.insert(s.programmeModules).values({
        programmeId: programme.id,
        moduleId: m.id,
        categoryId: major.id,
        isRequired: true,
        recommendedYear: input.year,
        recommendedSemester: 1,
      });
    }
    if (removed.length) {
      await tx.execute(sql`
        DELETE FROM prerequisites p USING modules m, modules r
        WHERE p.module_id = m.id AND p.prerequisite_module_id = r.id
          AND m.code = ${input.code} AND r.code IN (${sql.join(removed.map((c) => sql`${c}`), sql`, `)})`);
    }
  });

  for (const p of added) {
    const result = await q.addPrerequisite(programme.id, input.code, p);
    if (!result.ok) return { ok: false as const, loops: result.loops };
  }
  return { ok: true as const };
}

/** The programme an admin manages. */
export async function getManagedProgramme() {
  return (await managedProgramme()).name;
}

/**
 * The constraint a write broke (CHECK, UNIQUE, FOREIGN KEY or PRIMARY KEY), so the
 * database's refusal can be shown in words. Null when it wasn't a constraint.
 */
function brokenConstraint(err: unknown) {
  const pg = ((err as { cause?: unknown })?.cause ?? err) as { code?: string; constraint_name?: string };
  return pg?.code?.startsWith("23") ? (pg.constraint_name ?? null) : null;
}

/** The message a trigger raised (SQLSTATE P0001), which is written to be shown as is. */
function triggerMessage(err: unknown) {
  const pg = ((err as { cause?: unknown })?.cause ?? err) as { code?: string; message?: string };
  return pg?.code === "P0001" ? (pg.message ?? null) : null;
}

const refused = (field: string | null, message: string): Refusal => ({ ok: false, field, message });

/* -------------------------------------------------------------- terms */

const seasonName = (season: Season) => `${season[0].toUpperCase()}${season.slice(1)}`;

export async function listTerms(): Promise<AdminTerm[]> {
  const rows = await db
    .select({
      id: s.terms.id,
      season: s.terms.season,
      year: s.terms.year,
      startsOn: s.terms.startsOn,
      endsOn: s.terms.endsOn,
      registrationOpensOn: s.terms.registrationOpensOn,
      registrationClosesOn: s.terms.registrationClosesOn,
      sections: sql<number>`count(${s.sections.id})::int`,
    })
    .from(s.terms)
    .leftJoin(s.sections, eq(s.sections.termId, s.terms.id))
    .groupBy(s.terms.id)
    .orderBy(asc(s.terms.startsOn));
  const d = today();
  return rows.map((r) => ({
    ...r,
    name: termName(r),
    status:
      r.registrationOpensOn <= d && d <= r.registrationClosesOn
        ? ("registration" as const)
        : r.startsOn <= d && d <= r.endsOn
          ? ("now" as const)
          : d < r.startsOn
            ? ("upcoming" as const)
            : ("ended" as const),
  }));
}

type TermInput = Omit<AdminTerm, "id" | "name" | "sections" | "status"> & { id: number | null };

/** Adds or updates a term. Date order and duplicates are left to the database, and its refusal comes back in words. */
export async function saveTerm(input: TermInput): Promise<{ ok: true; id: number } | Refusal> {
  const values = {
    season: input.season,
    year: input.year,
    startsOn: input.startsOn,
    endsOn: input.endsOn,
    registrationOpensOn: input.registrationOpensOn,
    registrationClosesOn: input.registrationClosesOn,
  };
  try {
    const [row] = input.id
      ? await db.update(s.terms).set(values).where(eq(s.terms.id, input.id)).returning({ id: s.terms.id })
      : await db.insert(s.terms).values(values).returning({ id: s.terms.id });
    return { ok: true, id: row.id };
  } catch (err) {
    switch (brokenConstraint(err)) {
      case "terms_dates_order":
        return refused("endsOn", "The term has to end after it starts. Check the end date.");
      case "terms_registration_order":
        return refused("registrationClosesOn", "Registration has to close on or after the day it opens.");
      case "terms_season_year_key":
        return refused("season", `${seasonName(input.season)} ${input.year} is already in the list. Edit that term instead.`);
      case "terms_year_range":
        return refused("year", "Use a year between 2000 and 2100.");
    }
    throw err;
  }
}

/** Deletes a term and its sections. The database refuses while students are registered in any of them. */
export async function deleteTerm(id: number): Promise<{ ok: true } | Refusal> {
  try {
    await db.delete(s.terms).where(eq(s.terms.id, id));
    return { ok: true };
  } catch (err) {
    if (brokenConstraint(err) === "enrollments_section_id_sections_id_fk") {
      return refused(null, "Students are registered in this term's sections, so it can't be deleted.");
    }
    throw err;
  }
}

/* ----------------------------------------------------------- sections */

/** Each section in a term with its weekly classes and how many students hold a seat. */
export async function listSections(termId: number): Promise<AdminSection[]> {
  const [rows, meetings] = await Promise.all([
    db
      .select({
        id: s.sections.id,
        termId: s.sections.termId,
        module: s.modules.code,
        title: s.modules.title,
        code: s.sections.code,
        capacity: s.sections.capacity,
        instructor: s.sections.instructor,
        enrolled: sql<number>`(SELECT count(*)::int FROM enrollments e WHERE e.section_id = ${s.sections.id} AND e.status = 'registered')`,
      })
      .from(s.sections)
      .innerJoin(s.modules, eq(s.modules.id, s.sections.moduleId))
      .where(eq(s.sections.termId, termId))
      .orderBy(asc(s.modules.code), asc(s.sections.code)),
    db
      .select({
        sectionId: s.sectionMeetings.sectionId,
        weekday: s.sectionMeetings.weekday,
        startsAt: s.sectionMeetings.startsAt,
        endsAt: s.sectionMeetings.endsAt,
        room: s.sectionMeetings.room,
      })
      .from(s.sectionMeetings)
      .innerJoin(s.sections, eq(s.sections.id, s.sectionMeetings.sectionId))
      .where(eq(s.sections.termId, termId))
      .orderBy(asc(s.sectionMeetings.weekday), asc(s.sectionMeetings.startsAt)),
  ]);
  return rows.map((r) => ({
    ...r,
    instructor: r.instructor ?? "",
    meetings: meetings
      .filter((m) => m.sectionId === r.id)
      .map((m) => ({ weekday: m.weekday, startsAt: m.startsAt.slice(0, 5), endsAt: m.endsAt.slice(0, 5), room: m.room ?? "" })),
  }));
}

/** Modules a section can be for: the managed programme's catalogue, by code. */
export async function listSectionModules() {
  const programme = await managedProgramme();
  return (await programmeGraph(programme.id)).nodes
    .map(({ code, title }) => ({ code, title }))
    .sort((a, b) => a.code.localeCompare(b.code));
}

type SectionInput = Omit<AdminSection, "id" | "title" | "enrolled"> & { id: number | null };

/**
 * Adds or updates a section and replaces its weekly classes, in one transaction.
 * Duplicate codes, capacity and class times are left to the database.
 */
export async function saveSection(input: SectionInput): Promise<{ ok: true; id: number } | Refusal> {
  try {
    const id = await db.transaction(async (tx) => {
      const [m] = await tx.select({ id: s.modules.id }).from(s.modules).where(eq(s.modules.code, input.module));
      const values = { termId: input.termId, moduleId: m.id, code: input.code, capacity: input.capacity, instructor: input.instructor || null };
      const [row] = input.id
        ? await tx.update(s.sections).set(values).where(eq(s.sections.id, input.id)).returning({ id: s.sections.id })
        : await tx.insert(s.sections).values(values).returning({ id: s.sections.id });
      await tx.delete(s.sectionMeetings).where(eq(s.sectionMeetings.sectionId, row.id));
      if (input.meetings.length) {
        await tx.insert(s.sectionMeetings).values(
          input.meetings.map((x) => ({ sectionId: row.id, weekday: x.weekday, startsAt: x.startsAt, endsAt: x.endsAt, room: x.room || null })),
        );
      }
      return row.id;
    });
    return { ok: true, id };
  } catch (err) {
    switch (brokenConstraint(err)) {
      case "sections_module_term_code_key": {
        const [t] = await db.select({ season: s.terms.season, year: s.terms.year }).from(s.terms).where(eq(s.terms.id, input.termId));
        return refused("code", `${formatCode(input.module)} already has a section ${input.code}${t ? ` in ${termName(t)}` : ""}. Use another code.`);
      }
      case "sections_code_format":
        return refused("code", "Use a section code like A, B or A1.");
      case "sections_capacity_positive":
        return refused("capacity", "Capacity has to be at least 1.");
      case "section_meetings_time_order":
        return refused("meetings", "Each class has to end after it starts.");
      case "section_meetings_section_id_weekday_starts_at_pk":
        return refused("meetings", "Two classes can't start at the same time on the same day.");
      case "section_meetings_weekday_range":
        return refused("meetings", "Choose a day for each class.");
    }
    throw err;
  }
}

/** Deletes a section and its classes. The database refuses while students hold a seat in it. */
export async function deleteSection(id: number): Promise<{ ok: true } | Refusal> {
  try {
    await db.delete(s.sections).where(eq(s.sections.id, id));
    return { ok: true };
  } catch (err) {
    if (brokenConstraint(err) === "enrollments_section_id_sections_id_fk") {
      return refused(null, "Students are registered in this section, so it can't be deleted.");
    }
    throw err;
  }
}

/* ------------------------------------------------------------- onboarding */

/** What /welcome offers: each programme's required modules by year, passing grades and the placement exams. */
export async function getOnboardingOptions(): Promise<OnboardingOptions> {
  const [programmes, rows, grades, placements] = await Promise.all([
    db.select({ id: s.programmes.id, code: s.programmes.code, name: s.programmes.name }).from(s.programmes).orderBy(asc(s.programmes.name)),
    db
      .select({
        programmeId: s.programmeModules.programmeId,
        code: s.modules.code,
        title: s.modules.title,
        credits: s.modules.credits,
        year: s.programmeModules.recommendedYear,
        semester: s.programmeModules.recommendedSemester,
      })
      .from(s.programmeModules)
      .innerJoin(s.modules, eq(s.modules.id, s.programmeModules.moduleId))
      .where(eq(s.programmeModules.isRequired, true))
      .orderBy(asc(s.programmeModules.recommendedYear), asc(s.programmeModules.recommendedSemester), asc(s.modules.code)),
    db.select({ code: s.grades.code }).from(s.grades).where(eq(s.grades.isPass, true)).orderBy(desc(s.grades.rank)),
    db
      .select({ subject: s.placementTests.subject, name: s.placementTests.name, remedial: s.placementTests.remedialCourseCode })
      .from(s.placementTests)
      .orderBy(asc(s.placementTests.subject)),
  ]);
  return {
    programmes: programmes.map((p) => ({
      code: p.code,
      name: p.name,
      modules: rows.filter((r) => r.programmeId === p.id).map(({ code, title, credits, year, semester }) => ({ code, title, credits, year, semester })),
    })),
    grades: grades.map((g) => g.code),
    placements,
  };
}

/**
 * Finishes /welcome: the student's profile, the modules they've already passed and
 * their placement exams, in one transaction. `userId` is the signed-in Better Auth user.
 */
export async function createStudentProfile(input: {
  userId: string;
  studentNumber: string;
  programme: string;
  completed: { code: string; grade: string }[];
  placements: { subject: string; method: "exam" | "remedial_course" }[];
}): Promise<{ ok: true; programme: string } | Refusal> {
  const user = { id: input.userId };
  try {
    return await db.transaction(async (tx) => {
      const [programme] = await tx.select({ id: s.programmes.id, name: s.programmes.name }).from(s.programmes).where(eq(s.programmes.code, input.programme));
      if (!programme) return refused("programme", "Choose your programme.");

      await tx.insert(s.students).values({ userId: user.id, studentNumber: input.studentNumber, programmeId: programme.id });

      if (input.completed.length) {
        const ids = await tx
          .select({ id: s.modules.id, code: s.modules.code })
          .from(s.modules)
          .where(inArray(s.modules.code, input.completed.map((c) => c.code)));
        const idOf = new Map(ids.map((r) => [r.code, r.id]));
        await tx
          .insert(s.priorCredits)
          .values(input.completed.filter((c) => idOf.has(c.code)).map((c) => ({ studentId: user.id, moduleId: idOf.get(c.code)!, grade: c.grade })));
      }
      if (input.placements.length) {
        const tests = await tx.select({ id: s.placementTests.id, subject: s.placementTests.subject }).from(s.placementTests);
        const idOf = new Map(tests.map((t) => [t.subject, t.id]));
        await tx
          .insert(s.studentPlacements)
          .values(input.placements.filter((p) => idOf.has(p.subject)).map((p) => ({ studentId: user.id, placementTestId: idOf.get(p.subject)!, method: p.method })));
      }
      return { ok: true as const, programme: programme.name };
    });
  } catch (err) {
    switch (brokenConstraint(err)) {
      case "students_student_number_unique":
        return refused("studentId", `Student ID ${input.studentNumber} is already registered. Check the number on your student card.`);
      case "students_number_format":
        return refused("studentId", "Your student ID has 6 digits.");
      case "students_pkey":
        return refused(null, "This account already has a student profile. Reload the page to see your dashboard.");
    }
    const message = triggerMessage(err);
    if (message) return refused(null, message);
    throw err;
  }
}

/* ------------------------------------------------------- prerequisites */

export async function listPrerequisites(): Promise<AdminPrerequisite[]> {
  const rows = await db.execute<AdminPrerequisite & Record<string, unknown>>(sql`
    SELECT m.code AS module, m.title AS "moduleTitle", r.code AS needs, r.title AS "needsTitle", p.min_grade AS "minGrade"
    FROM prerequisites p
    JOIN modules m ON m.id = p.module_id
    JOIN modules r ON r.id = p.prerequisite_module_id
    ORDER BY m.code, r.code`);
  return [...rows];
}

/** Passing grade codes from best to worst, for the minimum-grade select. */
export async function listGrades(): Promise<string[]> {
  const rows = await db.select({ code: s.grades.code }).from(s.grades).where(eq(s.grades.isPass, true)).orderBy(asc(s.grades.rank));
  return rows.map((r) => r.code);
}

export type PrerequisiteRefusal = Refusal & { loops?: { prerequisite: string; chain: string[] }[] };

/**
 * Adds a prerequisite link or changes its minimum grade. A new link goes through
 * addPrerequisite, which runs the loop check (and the database trigger backs it up).
 */
export async function savePrerequisite(input: {
  module: string;
  needs: string;
  minGrade: string | null;
  isNew: boolean;
}): Promise<{ ok: true } | PrerequisiteRefusal> {
  const pair = sql`module_id = (SELECT id FROM modules WHERE code = ${input.module})
    AND prerequisite_module_id = (SELECT id FROM modules WHERE code = ${input.needs})`;
  if (input.isNew) {
    if (input.module === input.needs) return refused("needs", "A module can't need itself.");
    const [found] = await db.execute(sql`SELECT 1 FROM prerequisites WHERE ${pair}`);
    if (found) return refused("needs", `${formatCode(input.module)} already needs ${formatCode(input.needs)}. Choose its row to change the grade.`);
    const programme = await managedProgramme();
    const added = await q.addPrerequisite(programme.id, input.module, input.needs);
    if (!added.ok) return { ok: false, field: null, message: added.message, loops: added.loops };
  }
  try {
    await db.execute(sql`UPDATE prerequisites SET min_grade = ${input.minGrade} WHERE ${pair}`);
  } catch (err) {
    if (brokenConstraint(err)) return refused("minGrade", "Choose a grade from the list.");
    throw err;
  }
  return { ok: true };
}

export async function deletePrerequisite(module: string, needs: string): Promise<{ ok: true }> {
  await db.execute(sql`
    DELETE FROM prerequisites
    WHERE module_id = (SELECT id FROM modules WHERE code = ${module})
      AND prerequisite_module_id = (SELECT id FROM modules WHERE code = ${needs})`);
  return { ok: true };
}

/* ------------------------------------------------------------ students */

/** Every student account, with or without a finished profile. */
export async function listStudents(): Promise<AdminStudent[]> {
  const programme = await managedProgramme();
  const [{ required }] = await db.execute<{ required: number }>(sql`
    SELECT coalesce(sum(credits_required), 0)::int AS required FROM programme_requirements WHERE programme_id = ${programme.id}`);
  const rows = await db.execute<Omit<AdminStudent, "unitsRequired" | "signIn"> & { providers: string[] }>(sql`
    SELECT u.id, u.name, u.email, to_char(u.created_at, 'YYYY-MM-DD') AS joined,
           st.student_number AS "studentNumber",
           CASE WHEN st.user_id IS NULL THEN NULL ELSE student_class_level(u.id) END AS "classLevel",
           CASE WHEN st.user_id IS NULL THEN 0 ELSE student_units_completed(u.id) END AS "unitsPassed",
           (SELECT count(*)::int FROM enrollments e
            WHERE e.student_id = u.id AND e.status = 'registered' AND e.grade IS NULL) AS registered,
           coalesce((SELECT array_agg(DISTINCT a.provider_id) FROM account a WHERE a.user_id = u.id), '{}') AS providers
    FROM "user" u
    LEFT JOIN students st ON st.user_id = u.id
    WHERE u.role = 'student'
    ORDER BY u.name`);
  return rows.map(({ providers, ...r }) => ({
    ...r,
    unitsRequired: required,
    signIn: [...(providers.includes("credential") ? ["password" as const] : []), ...(providers.includes("google") ? ["google" as const] : [])],
  }));
}

/** One student's progress by requirement, placements and open registrations. Null without a profile. */
export async function getStudentDetail(id: string): Promise<AdminStudentDetail | null> {
  const [profile] = await db.select({ id: s.students.userId }).from(s.students).where(eq(s.students.userId, id));
  if (!profile) return null;
  const [summary, placements, registrations] = await Promise.all([
    q.getCreditSummary(id),
    db.execute<{ name: string; cleared: "exam" | "remedial_course" | null }>(sql`
      SELECT pt.name, sp.method AS cleared
      FROM placement_tests pt
      LEFT JOIN student_placements sp ON sp.placement_test_id = pt.id AND sp.student_id = ${id}
      ORDER BY pt.name`),
    db.execute<{ code: string; title: string; section: string; season: Season; year: number }>(sql`
      SELECT m.code, m.title, s.code AS section, t.season, t.year
      FROM enrollments e
      JOIN sections s ON s.id = e.section_id
      JOIN terms t ON t.id = s.term_id
      JOIN modules m ON m.id = s.module_id
      WHERE e.student_id = ${id} AND e.status = 'registered' AND e.grade IS NULL
      ORDER BY t.starts_on, m.code`),
  ]);
  return {
    byRequirement: summary.categories.map((c) => ({ label: c.name, completed: c.earned, inProgress: c.inProgress, required: c.required })),
    placements: [...placements],
    registrations: registrations.map(({ season, year, ...r }) => ({ ...r, term: termName({ season, year }) })),
  };
}

/* ------------------------------------------------------------- reports */

const LEVELS = ["Freshman", "Sophomore", "Junior", "Senior"];

/**
 * The department's view: students by class level, and for each module how many
 * students could take it next against the seats offered in the registration term.
 * "Could take it" uses module_blockers(), so it means every rule is met, whether
 * or not a section is offered.
 */
export async function getDepartmentReport(): Promise<DepartmentReport> {
  const programme = await managedProgramme();
  const term = await registrationTerm();
  const [counts, levels, demand, offered] = await Promise.all([
    db.execute<{ students: number; unfinished: number }>(sql`
      SELECT count(st.user_id)::int AS students, (count(*) - count(st.user_id))::int AS unfinished
      FROM "user" u LEFT JOIN students st ON st.user_id = u.id
      WHERE u.role = 'student'`),
    db.execute<{ level: string; count: number }>(sql`
      SELECT student_class_level(user_id) AS level, count(*)::int AS count
      FROM students WHERE programme_id = ${programme.id} GROUP BY 1`),
    db.execute<{ code: string; title: string; ready: number; registered: number }>(sql`
      WITH pm AS (
        SELECT m.id, m.code, m.title, pm.recommended_year, pm.recommended_semester
        FROM programme_modules pm JOIN modules m ON m.id = pm.module_id
        WHERE pm.programme_id = ${programme.id}
      ),
      st AS (SELECT user_id FROM students WHERE programme_id = ${programme.id}),
      reg AS (
        SELECT DISTINCT e.student_id, s.module_id FROM enrollments e JOIN sections s ON s.id = e.section_id
        WHERE e.status = 'registered' AND e.grade IS NULL
      )
      SELECT pm.code, pm.title,
             count(st.user_id) FILTER (
               WHERE NOT EXISTS (SELECT 1 FROM reg WHERE reg.student_id = st.user_id AND reg.module_id = pm.id)
                 AND NOT EXISTS (SELECT 1 FROM module_blockers(st.user_id, pm.id))
             )::int AS ready,
             count(st.user_id) FILTER (
               WHERE EXISTS (SELECT 1 FROM reg WHERE reg.student_id = st.user_id AND reg.module_id = pm.id)
             )::int AS registered
      FROM pm LEFT JOIN st ON true
      GROUP BY pm.code, pm.title, pm.recommended_year, pm.recommended_semester
      ORDER BY pm.recommended_year, pm.recommended_semester, pm.code`),
    term
      ? db.execute<{ code: string; sections: number; seats: number }>(sql`
          SELECT m.code, count(*)::int AS sections, sum(s.capacity)::int AS seats
          FROM sections s JOIN modules m ON m.id = s.module_id
          WHERE s.term_id = ${term.id} GROUP BY m.code`)
      : Promise.resolve([] as { code: string; sections: number; seats: number }[]),
  ]);
  const seats = new Map(offered.map((o) => [o.code, o]));
  return {
    term: term ? termName(term) : null,
    students: counts[0].students,
    unfinished: counts[0].unfinished,
    byLevel: LEVELS.map((level) => ({ level, count: levels.find((l) => l.level === level)?.count ?? 0 })),
    demand: demand
      .map((d) => ({ ...d, sections: seats.get(d.code)?.sections ?? 0, seats: seats.get(d.code)?.seats ?? 0 }))
      .filter((d) => d.ready > 0 || d.registered > 0 || d.sections > 0),
  };
}

/* ---------------------------------------------------------------- helpers */

function joinAnd(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

/** "IST 3020, SWE 2040, MTH 2030 and 4 more" */
function listCodes(codes: string[]) {
  const shown = codes.slice(0, 3).map(formatCode);
  return joinAnd(codes.length > 3 ? [...shown, `${codes.length - 3} more`] : shown);
}

const PILL_TITLE = 26;
const ABBREVIATIONS: [RegExp, string][] = [
  [/\bIntroduction to\b/g, "Intro to"],
  [/\band\b/g, "&"],
  [/\bEngineering\b/g, "Eng."],
  [/\bApplications?\b/g, "App."],
  [/\bDevelopment\b/g, "Dev."],
  [/\bProgramming\b/g, "Prog."],
  [/\bManagement\b/g, "Mgmt."],
  [/\bInformation\b/g, "Info."],
  [/\bFundamentals\b/g, "Fund."],
];

/** A shorter title for map pills and plan columns, or undefined when the full one fits. */
function shorten(title: string) {
  if (title.length <= PILL_TITLE) return undefined;
  let short = title;
  for (const [pattern, abbreviation] of ABBREVIATIONS) {
    short = short.replace(pattern, abbreviation);
    if (short.length <= PILL_TITLE) return short;
  }
  return `${short.slice(0, PILL_TITLE - 1).trimEnd()}…`;
}
