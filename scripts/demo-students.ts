/**
 * Creates 70 demo student accounts with varied, realistic histories (password: routeplanner).
 * Safe to run more than once: it deletes its own accounts (by the emails below) and makes them
 * again. The same seed gives the same students every time.
 *
 *   npm run db:demo-students
 *
 * Each student is simulated term by term through the SWE UG23 programme, so every history
 * follows the real rules: a module is only taken once its prerequisites are passed (at the
 * minimum grade where one is set), its placement exam is cleared and the class standing it
 * needs is reached. Students differ in how far they've got (new Freshmen to Seniors), how well
 * they do (grades, including some Fs), how fast they go (some fall behind) and how they
 * cleared placements. Six accounts never finished /welcome.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { sql } from "drizzle-orm";
import { db } from "../lib/db";

const PASSWORD = "routeplanner";
const SEED = 2026;
const UNFINISHED = 6;
const MAX_TERM_CREDITS = 18;

// 70 students. USIU-Africa draws from across Kenya, the region and beyond.
const NAMES = [
  "Brian Kiprono", "Faith Wanjiku", "Kevin Otieno", "Mercy Achieng", "Dennis Mutua", "Grace Njeri", "Collins Wafula",
  "Sharon Chebet", "Ian Kamau", "Purity Mwende", "Victor Ochieng", "Esther Nyambura", "Hassan Abdi", "Amina Hassan",
  "Samuel Kariuki", "Joy Atieno", "Felix Barasa", "Lilian Jepkoech", "Martin Njoroge", "Winnie Akinyi", "Eric Kiptoo",
  "Diana Wairimu", "Peter Omondi", "Caroline Mumbua", "Abdullahi Mohamed", "Fatuma Ali", "George Simiyu", "Ruth Chepkemoi",
  "Joseph Gitau", "Cynthia Awino", "Daniel Kimani", "Naomi Wangari", "Allan Okoth", "Ivy Kendi", "Moses Lagat",
  "Beatrice Nduta", "Chinedu Okafor", "Adaeze Nwosu", "Tunde Adeyemi", "Ngozi Eze", "Joel Mugisha", "Patience Nakato",
  "Emmanuel Mwakyusa", "Neema Massawe", "Eric Habimana", "Aline Uwase", "Dawit Bekele", "Hiwot Tesfaye", "Arjun Patel",
  "Priya Shah", "Deng Garang", "Achol Mayen", "Liam Mwangi", "Zawadi Mkamba", "Omar Said", "Halima Swaleh", "Kelvin Rotich",
  "Tabitha Moraa", "Stephen Nyamweya", "Gladys Kerubo", "Austin Muriuki", "Salome Wambui", "Bonface Kipkemboi",
  "Rose Adhiambo", "Elvis Juma", "Cheryl Muthoni", "Nelson Onyango", "Lucy Jeruto", "Mark Ndungu", "Yvonne Kemunto",
];

/* ------------------------------------------------------------- randomness */

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
const chance = (p: number) => rand() < p;
const pickOne = <T>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
function shuffle<T>(xs: T[]) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function weighted<T extends string>(weights: Partial<Record<T, number>>): T {
  const entries = Object.entries(weights) as [T, number][];
  let r = rand() * entries.reduce((a, [, w]) => a + w, 0);
  for (const [k, w] of entries) if ((r -= w) <= 0) return k;
  return entries.at(-1)![0];
}

type Ability = "strong" | "steady" | "struggling";
const GRADE_WEIGHTS: Record<Ability, Record<string, number>> = {
  strong: { A: 30, "A-": 25, "B+": 20, B: 12, "B-": 6, "C+": 4, C: 2, "C-": 1 },
  steady: { A: 8, "A-": 12, "B+": 18, B: 20, "B-": 15, "C+": 12, C: 8, "C-": 4, "D+": 2, F: 1 },
  struggling: { A: 2, "A-": 4, "B+": 8, B: 12, "B-": 14, "C+": 15, C: 15, "C-": 12, "D+": 6, D: 5, F: 7 },
};
/** Chance a student puts a module off to a later term. */
const SKIP: Record<Ability, number> = { strong: 0.02, steady: 0.08, struggling: 0.22 };

/* ---------------------------------------------------------------- catalogue */

type Mod = {
  code: string;
  credits: number;
  cat: string;
  required: boolean;
  year: number;
  semester: number;
  placement: string | null;
  minUnits: number;
  needs: { code: string; minRank: number }[];
};

async function loadCatalogue() {
  const grades = await db.execute<{ code: string; rank: number; pass: boolean }>(sql`SELECT code, rank, is_pass AS pass FROM grades`);
  const rankOf = new Map(grades.map((g) => [g.code, g.rank]));
  const passRank = Math.min(...grades.filter((g) => g.pass).map((g) => g.rank));

  const rows = await db.execute<Omit<Mod, "needs">>(sql`
    SELECT m.code, m.credits, rc.code AS cat, pm.is_required AS required,
           pm.recommended_year AS year, pm.recommended_semester AS semester,
           pt.subject AS placement, coalesce(cl.min_units, 0) AS "minUnits"
    FROM programme_modules pm
    JOIN programmes p ON p.id = pm.programme_id AND p.code = 'SWE-UG23'
    JOIN modules m ON m.id = pm.module_id
    JOIN requirement_categories rc ON rc.id = pm.category_id
    LEFT JOIN placement_tests pt ON pt.id = m.placement_test_id
    LEFT JOIN class_levels cl ON cl.id = m.min_class_level_id`);
  const links = await db.execute<{ module: string; needs: string; minGrade: string | null }>(sql`
    SELECT m.code AS module, r.code AS needs, p.min_grade AS "minGrade"
    FROM prerequisites p JOIN modules m ON m.id = p.module_id JOIN modules r ON r.id = p.prerequisite_module_id`);

  const mods = rows.map((r) => ({
    ...r,
    needs: links.filter((l) => l.module === r.code).map((l) => ({ code: l.needs, minRank: l.minGrade ? rankOf.get(l.minGrade)! : passRank })),
  }));
  // Terms in programme order: Year 1 semester 1, Year 1 semester 2, ...
  const slots = [...new Set(mods.map((m) => `${m.year}.${m.semester}`))].sort((a, b) => Number(a) - Number(b));
  const slotOf = (m: Mod) => slots.indexOf(`${m.year}.${m.semester}`) + 1;
  const subjects = (await db.execute<{ subject: string }>(sql`SELECT subject FROM placement_tests`)).map((r) => r.subject);
  return { mods, rankOf, passRank, slots, slotOf, subjects };
}

/* --------------------------------------------------------------- simulation */

type Student = {
  name: string;
  email: string;
  number: string;
  joined: string;
  ability: Ability;
  terms: number;
  placements: { subject: string; method: "exam" | "remedial_course" }[];
  results: { code: string; grade: string }[];
};

function simulate(
  cat: Awaited<ReturnType<typeof loadCatalogue>>,
  terms: number,
  ability: Ability,
  cleared: Set<string>,
  forceLowEnglish: boolean,
) {
  // Electives: one foreign language (I then II), two SWE electives, one general education elective.
  const pool = (c: string) => cat.mods.filter((m) => m.cat === c && !m.required);
  const languages = Object.values(Object.groupBy(pool("foreign_language"), (m) => m.code.slice(0, 3))).filter((g) => g && g.length >= 2);
  const language = pickOne(languages)!.sort((a, b) => a.code.localeCompare(b.code)).slice(0, 2);
  const chosen = new Set([...language, ...shuffle(pool("swe_electives")).slice(0, 2), ...shuffle(pool("gen_ed_electives")).slice(0, 1)].map((m) => m.code));
  const plan = cat.mods.filter((m) => m.required || chosen.has(m.code));

  const best = new Map<string, number>(); // module -> grade rank, for every attempt
  const results: { code: string; grade: string }[] = [];
  const passedUnits = () => results.filter((r) => cat.rankOf.get(r.grade)! >= cat.passRank).reduce((a, r) => a + plan.find((m) => m.code === r.code)!.credits, 0);

  for (let term = 1; term <= terms; term++) {
    const units = passedUnits();
    // Anything due by this term that hasn't been attempted, earliest first.
    const due = plan
      .filter((m) => cat.slotOf(m) <= term && !best.has(m.code))
      .sort((a, b) => cat.slotOf(a) - cat.slotOf(b) || a.code.localeCompare(b.code));
    let credits = 0;
    for (const m of due) {
      if (credits + m.credits > MAX_TERM_CREDITS) break;
      const ready =
        m.needs.every((n) => (best.get(n.code) ?? 0) >= n.minRank) && (!m.placement || cleared.has(m.placement)) && units >= m.minUnits;
      if (!ready || chance(SKIP[ability])) continue;
      let grade = weighted(GRADE_WEIGHTS[ability]);
      if (m.code === "ENG1106" && forceLowEnglish) grade = "C-";
      best.set(m.code, cat.rankOf.get(grade)!);
      results.push({ code: m.code, grade });
      credits += m.credits;
    }
  }
  return results;
}

/* --------------------------------------------------------------------- main */

async function main() {
  if (new Set(NAMES).size !== 70) throw new Error("Names must be 70 and unique.");
  const cat = await loadCatalogue();
  const hash = await hashPassword(PASSWORD);

  // Terms completed: 16 each around Freshman, Sophomore, Junior and Senior, from brand new to final year.
  const termPlan = shuffle([
    ...[0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    ...Array.from({ length: 16 }, (_, i) => (i % 2 ? 3 : 2)),
    ...Array.from({ length: 16 }, (_, i) => (i % 2 ? 5 : 4)),
    ...Array.from({ length: 16 }, (_, i) => (i % 2 ? 8 : 7)),
  ]);

  const usedNumbers = new Set(["667812", "990001", "990002", "990003"]);
  const students: Student[] = NAMES.map((name, i) => {
    const [first, last] = name.toLowerCase().split(" ");
    let number = "";
    do number = String(640000 + Math.floor(rand() * 40000));
    while (usedNumbers.has(number));
    usedNumbers.add(number);
    const terms = i < UNFINISHED ? 0 : termPlan[i - UNFINISHED];
    const ability = weighted<Ability>({ strong: 25, steady: 50, struggling: 25 });

    // Placements: most passed the exam, some took the remedial course, and a few new students haven't cleared one yet.
    const placements = cat.subjects.flatMap((subject) => {
      if (terms <= 1 && chance(0.18)) return [];
      return [{ subject, method: chance(ability === "struggling" ? 0.4 : 0.15) ? ("remedial_course" as const) : ("exam" as const) }];
    });
    const cleared = new Set(placements.map((p) => p.subject));
    const joined = new Date(Date.UTC(2026, 7, 20 + Math.floor(rand() * 60))).toISOString().slice(0, 10);

    return {
      name,
      email: `${first}.${last}@usiu.ac.ke`,
      number,
      joined,
      ability,
      terms,
      placements: i < UNFINISHED ? [] : placements,
      results: i < UNFINISHED ? [] : simulate(cat, terms, ability, cleared, i % 9 === 4),
    };
  });

  const emails = students.map((s) => s.email);
  const moduleId = new Map(
    (await db.execute<{ id: number; code: string }>(sql`SELECT id, code FROM modules`)).map((m) => [m.code, m.id]),
  );
  const testId = new Map(
    (await db.execute<{ id: number; subject: string }>(sql`SELECT id, subject FROM placement_tests`)).map((t) => [t.subject, t.id]),
  );

  await db.transaction(async (tx) => {
    // Start clean: deleting the user removes their account, sessions, profile, placements and results.
    await tx.execute(sql`DELETE FROM "user" WHERE email IN (${sql.join(emails.map((e) => sql`${e}`), sql`, `)})`);

    for (const [i, st] of students.entries()) {
      const id = randomUUID();
      await tx.execute(sql`
        INSERT INTO "user" (id, name, email, email_verified, role, created_at, updated_at)
        VALUES (${id}, ${st.name}, ${st.email}, true, 'student', ${st.joined}::timestamp, ${st.joined}::timestamp)`);
      await tx.execute(sql`
        INSERT INTO account (account_id, provider_id, user_id, password, created_at, updated_at)
        VALUES (${id}, 'credential', ${id}, ${hash}, ${st.joined}::timestamp, ${st.joined}::timestamp)`);
      if (i < UNFINISHED) continue;

      await tx.execute(sql`
        INSERT INTO students (user_id, student_number, programme_id)
        SELECT ${id}, ${st.number}, id FROM programmes WHERE code = 'SWE-UG23'`);
      if (st.placements.length) {
        await tx.execute(sql`
          INSERT INTO student_placements (student_id, placement_test_id, method) VALUES
          ${sql.join(st.placements.map((p) => sql`(${id}, ${testId.get(p.subject)}, ${p.method})`), sql`, `)}`);
      }
      if (st.results.length) {
        await tx.execute(sql`
          INSERT INTO prior_credits (student_id, module_id, grade) VALUES
          ${sql.join(st.results.map((r) => sql`(${id}, ${moduleId.get(r.code)}, ${r.grade})`), sql`, `)}`);
      }
    }
  });

  // Report what the database now says about them.
  const summary = await db.execute<{ level: string; n: number; low: number; high: number }>(sql`
    SELECT student_class_level(u.id) AS level, count(*)::int AS n,
           min(student_units_completed(u.id))::int AS low, max(student_units_completed(u.id))::int AS high
    FROM "user" u JOIN students s ON s.user_id = u.id
    WHERE u.email IN (${sql.join(emails.map((e) => sql`${e}`), sql`, `)})
    GROUP BY 1 ORDER BY min(student_units_completed(u.id))`);
  console.log(`Created ${students.length} demo students (password: ${PASSWORD}).`);
  for (const s of summary) console.log(`  ${s.level.padEnd(10)} ${String(s.n).padStart(2)}  (${s.low}–${s.high} units)`);
  console.log(`  Unfinished profiles: ${UNFINISHED}`);
  const fails = students.reduce((a, s) => a + s.results.filter((r) => r.grade === "F").length, 0);
  const remedial = students.filter((s) => s.placements.some((p) => p.method === "remedial_course")).length;
  const missing = students.filter((s, i) => i >= UNFINISHED && s.placements.length < cat.subjects.length).length;
  console.log(`  ${fails} failed modules, ${remedial} students cleared a placement by remedial course, ${missing} still have one to clear.`);
  console.log(`  e.g. ${students[UNFINISHED].email}, ${students[UNFINISHED + 1].email}, ${students[0].email} (unfinished)`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
