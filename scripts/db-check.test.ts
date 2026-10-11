/**
 * Database acceptance checks. Runs against DATABASE_URL after `db:migrate` and `db:seed`.
 * Creates its own test students and terms, and deletes them at the end.
 *
 *   npm run db:check
 */
import "dotenv/config";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "../lib/db";
import {
  addPrerequisite,
  confirmRegistration,
  getCreditSummary,
  getCreditsByTerm,
  getPrerequisiteChain,
  getProgrammeGraph,
  getStudentModules,
} from "../lib/db/queries";
import { findLoops, topoSort } from "../lib/graph";

const one = async <T>(q: ReturnType<typeof sql>) => (await db.execute(q))[0] as T;

/** Runs a statement that must fail; returns the Postgres error. */
async function rejects(q: ReturnType<typeof sql>) {
  try {
    await db.execute(q);
  } catch (err) {
    return ((err as { cause?: unknown }).cause ?? err) as { code: string; detail?: string; message: string; constraint_name?: string };
  }
  assert.fail("expected the database to reject this");
}

const STUDENT = randomUUID();
const OTHER = randomUUID();
const ADMIN = randomUUID();
let programmeId = 0;
const termIds: number[] = [];
const section: Record<string, number> = {};

const day = (offset: number) => sql`current_date + ${offset}::int`;

before(async () => {
  programmeId = (await one<{ id: number }>(sql`SELECT id FROM programmes WHERE code = 'SWE-UG23'`)).id;

  await db.execute(sql`
    INSERT INTO "user" (id, name, email, role) VALUES
      (${STUDENT}, 'Test Student', ${`t-${STUDENT}@usiu.ac.ke`}, 'student'),
      (${OTHER},   'Other Student', ${`t-${OTHER}@usiu.ac.ke`}, 'student'),
      (${ADMIN},   'Test Admin', ${`t-${ADMIN}@usiu.ac.ke`}, 'admin')`);
  await db.execute(sql`
    INSERT INTO students (user_id, student_number, programme_id) VALUES
      (${STUDENT}, '990001', ${programmeId}), (${OTHER}, '990002', ${programmeId})`);
  await db.execute(sql`
    INSERT INTO student_placements (student_id, placement_test_id, method)
    SELECT ${STUDENT}, id, 'exam' FROM placement_tests`);

  // Finished all of Year 1 before CoursePath: B everywhere except a C- in ENG 1106.
  await db.execute(sql`
    INSERT INTO prior_credits (student_id, module_id, grade)
    SELECT ${STUDENT}, pm.module_id, CASE WHEN m.code = 'ENG1106' THEN 'C-' ELSE 'B' END
    FROM programme_modules pm JOIN modules m ON m.id = pm.module_id
    WHERE pm.programme_id = ${programmeId} AND pm.recommended_year = 1 AND pm.is_required`);

  // A term running now, one whose registration is open now, and one that's closed.
  const terms = await db.execute<{ id: number }>(sql`
    INSERT INTO terms (season, year, starts_on, ends_on, registration_opens_on, registration_closes_on) VALUES
      ('fall',   2091, ${day(-30)}, ${day(60)},  ${day(-60)}, ${day(10)}),
      ('spring', 2092, ${day(90)},  ${day(200)}, ${day(-5)},  ${day(80)}),
      ('summer', 2092, ${day(210)}, ${day(280)}, ${day(-100)}, ${day(-50)})
    RETURNING id`);
  termIds.push(...terms.map((t) => t.id));
  const [now, next, closed] = termIds;

  const make = async (key: string, code: string, term: number, sec = "A", capacity = 40) => {
    const r = await one<{ id: number }>(sql`
      INSERT INTO sections (module_id, term_id, code, capacity)
      SELECT id, ${term}, ${sec}, ${capacity} FROM modules WHERE code = ${code} RETURNING id`);
    section[key] = r.id;
  };
  await make("apt2080_now", "APT2080", now);
  for (const c of ["APT2080", "ENG2206", "SWE4900", "MTH2030", "APT2030", "SWE3020", "FRN1000", "SOC2201", "IST3020"]) {
    await make(c, c, next);
  }
  await make("APT2080_B", "APT2080", next, "B");
  await make("CMS3700_full", "CMS3700", next, "A", 1);
  await make("closed", "MTH2030", closed);
  await make("frn_old", "FRN1000", closed, "B");
});

after(async () => {
  await db.execute(sql`DELETE FROM "user" WHERE id IN (${STUDENT}, ${OTHER}, ${ADMIN})`);
  await db.execute(sql`DELETE FROM terms WHERE year IN (2091, 2092)`);
  await db.execute(sql`DELETE FROM prerequisites p USING modules m
                       WHERE p.module_id = m.id AND m.code = 'MTH1109'`);
  process.exit(0);
});

describe("catalogue (SWE UG23)", () => {
  test("150 units across six categories, 50 required slots", async () => {
    const r = await one<{ units: number; required: number; pools: number }>(sql`
      SELECT (SELECT sum(credits_required) FROM programme_requirements WHERE programme_id = ${programmeId})::int AS units,
             (SELECT count(*) FROM programme_modules WHERE programme_id = ${programmeId} AND is_required)::int AS required,
             (SELECT count(*) FROM programme_modules WHERE programme_id = ${programmeId} AND NOT is_required)::int AS pools`);
    assert.deepEqual(r, { units: 150, required: 45, pools: 22 }); // 45 named + 5 pool slots = 50 courses
  });

  test("Kahn's algorithm (lib/graph.ts) orders every module, no loops left", async () => {
    const { nodes } = await getProgrammeGraph(programmeId);
    const { order, hasCycle } = topoSort(nodes);
    assert.equal(hasCycle, false);
    assert.equal(order.length, 67);
    assert.ok(order.indexOf("IST1020") < order.indexOf("APT2080"));
    assert.ok(order.indexOf("SWE3020") < order.indexOf("SWE3050"));
  });

  test("critical path is the longest chain: IST1020 → APT2080 → SWE2030 → APT2010 → APT3040 → …", async () => {
    const { critical } = await getProgrammeGraph(programmeId);
    assert.equal(critical.size, 6);
    for (const c of ["IST1020", "APT2080", "SWE2030", "APT2010", "APT3040"]) assert.ok(critical.has(c), c);
    assert.ok(critical.has("SWE2040") || critical.has("APT3060"));
  });

  test("recursive CTE returns SWE 2040's whole chain in one query", async () => {
    const chain = await getPrerequisiteChain("SWE2040");
    assert.deepEqual(chain.map((r) => r.code), ["IST1020", "APT2080", "SWE2030", "APT2010", "APT3040"]);
    assert.equal(chain[0].depth, 5);
  });
});

describe("loop detection", () => {
  test("the advising form's own loop (SWE3020 ↔ SWE3050) is caught by the app check", async () => {
    const res = await addPrerequisite(programmeId, "SWE3020", "SWE3050");
    assert.equal(res.ok, false);
    assert.deepEqual(res.ok === false && res.loops, [{ prerequisite: "SWE3050", chain: ["SWE3020", "SWE3050"] }]);
  });

  test("…and by the database trigger if the app is bypassed", async () => {
    const err = await rejects(sql`
      INSERT INTO prerequisites (module_id, prerequisite_module_id)
      SELECT a.id, b.id FROM modules a, modules b WHERE a.code = 'SWE3020' AND b.code = 'SWE3050'`);
    assert.equal(err.code, "P0001");
    assert.equal(err.detail, "prerequisite_loop");
  });

  test("a long loop is caught too (IST1020 needing SWE2040, five links away)", async () => {
    const err = await rejects(sql`
      INSERT INTO prerequisites (module_id, prerequisite_module_id)
      SELECT a.id, b.id FROM modules a, modules b WHERE a.code = 'IST1020' AND b.code = 'SWE2040'`);
    assert.equal(err.detail, "prerequisite_loop");
  });

  test("findLoops names the chain behind a loop", () => {
    const modules = [
      { code: "A", prerequisites: [] },
      { code: "B", prerequisites: ["A"] },
      { code: "C", prerequisites: ["B"] },
    ];
    assert.deepEqual(findLoops(modules, "A", ["C"]), [{ prerequisite: "C", chain: ["A", "B", "C"] }]);
  });

  test("a harmless new prerequisite saves", async () => {
    const res = await addPrerequisite(programmeId, "MTH1109", "FIL1010");
    assert.equal(res.ok, true);
  });
});

describe("constraints", () => {
  const cases: [string, ReturnType<typeof sql>, string][] = [
    ["module code format", sql`INSERT INTO modules (code, title, credits) VALUES ('SW3030', 'X', 3)`, "modules_code_format"],
    ["credits 1–6", sql`INSERT INTO modules (code, title, credits) VALUES ('ZZZ9999', 'X', 0)`, "modules_credits_range"],
    ["blank title", sql`INSERT INTO modules (code, title, credits) VALUES ('ZZZ9999', '   ', 3)`, "modules_title_not_blank"],
    ["duplicate code", sql`INSERT INTO modules (code, title, credits) VALUES ('SWE3030', 'X', 3)`, "modules_code_unique"],
    ["self prerequisite", sql`INSERT INTO prerequisites SELECT id, id FROM modules WHERE code = 'SWE3030'`, "prerequisites_not_self"],
    ["student number is 6 digits", sql`UPDATE students SET student_number = '12AB' WHERE user_id = ${STUDENT}`, "students_number_format"],
    ["unknown grade", sql`UPDATE prior_credits SET grade = 'E' WHERE student_id = ${STUDENT}`, "prior_credits_grade_grades_code_fk"],
    ["term ends after it starts", sql`INSERT INTO terms (season, year, starts_on, ends_on, registration_opens_on, registration_closes_on) VALUES ('fall', 2093, '2093-09-01', '2093-08-01', '2093-07-01', '2093-07-30')`, "terms_dates_order"],
    ["role is student or admin", sql`UPDATE "user" SET role = 'superuser' WHERE id = ${STUDENT}`, "user_role_valid"],
  ];
  for (const [name, q, constraint] of cases) {
    test(name, async () => {
      const err = await rejects(q);
      assert.equal(err.constraint_name, constraint);
    });
  }

  test("only students get a student profile", async () => {
    const err = await rejects(sql`INSERT INTO students (user_id, student_number, programme_id) VALUES (${ADMIN}, '990003', ${programmeId})`);
    assert.equal(err.detail, "not_a_student");
  });

  test("withdrawn enrolments can't carry a grade", async () => {
    const err = await rejects(sql`
      INSERT INTO enrollments (student_id, section_id, status, grade) VALUES (${STUDENT}, ${section.frn_old}, 'withdrawn', 'A')`);
    assert.equal(err.constraint_name, "enrollments_withdrawn_has_no_grade");
  });

  test("deleting a module that others depend on is blocked", async () => {
    const err = await rejects(sql`DELETE FROM modules WHERE code = 'IST1020'`);
    assert.equal(err.code, "23503");
  });
});

describe("a student who finished Year 1", () => {
  test("is a Sophomore with 45 units, derived not stored", async () => {
    const r = await getCreditSummary(STUDENT);
    assert.equal(r.unitsCompleted, 45);
    assert.equal(r.classLevel, "Sophomore");
    assert.equal(r.required, 150);
    const by = Object.fromEntries(r.categories.map((c) => [c.code, c.earned]));
    assert.deepEqual(by, { major: 18, maths: 12, university_core: 12, gen_ed_electives: 3, foreign_language: 0, swe_electives: 0 });
  });

  test("module states and the reasons behind each lock", async () => {
    const mods = Object.fromEntries((await getStudentModules(STUDENT)).map((m) => [m.code, m]));
    assert.equal(mods.IST1020.state, "completed");
    assert.equal(mods.APT2080.state, "ready");
    assert.equal(mods.CMS3700.state, "ready"); // Sophomore standing reached
    assert.equal(mods.ENG2206.state, "locked");
    assert.deepEqual(mods.ENG2206.blockers.map((b) => b.message), ["ENG 2206 needs a C or better in ENG 1106."]);
    assert.deepEqual(
      mods.SWE4900.blockers.map((b) => b.reason).sort(),
      ["class_standing", "missing_prerequisite"],
    );
    assert.match(mods.SWE4900.blockers.find((b) => b.reason === "class_standing")!.message, /Senior standing \(90\+ units\)\. You have 45/);
  });

  test("a student with no placement result is told which exam to pass", async () => {
    const mods = Object.fromEntries((await getStudentModules(OTHER)).map((m) => [m.code, m]));
    assert.deepEqual(mods.IST1020.blockers.map((b) => b.message), [
      "IST 1020 needs a pass in the IST placement exam or IST 0999 first.",
    ]);
  });

  test("registers for a ready module", async () => {
    assert.deepEqual(await confirmRegistration(STUDENT, [section.APT2080]), { ok: true });
    const mods = Object.fromEntries((await getStudentModules(STUDENT)).map((m) => [m.code, m]));
    assert.equal(mods.APT2080.state, "registered"); // next term hasn't started
  });

  test("can't register twice for the same module", async () => {
    const r = await confirmRegistration(STUDENT, [section.APT2080_B]);
    assert.equal(r.ok === false && r.reason, "already_registered");
  });

  test("is blocked from ENG 2206 by the grade rule, with a readable message", async () => {
    const r = await confirmRegistration(STUDENT, [section.ENG2206]);
    assert.deepEqual(r, { ok: false, reason: "grade_too_low", message: "ENG 2206 needs a C or better in ENG 1106." });
  });

  test("is blocked from the capstone (prerequisite + Senior standing)", async () => {
    const r = await confirmRegistration(STUDENT, [section.SWE4900]);
    assert.equal(r.ok, false);
  });

  test("over 18 credits in a term is refused, and nothing is saved", async () => {
    const before = await one<{ n: number }>(sql`SELECT count(*)::int AS n FROM enrollments WHERE student_id = ${STUDENT}`);
    const r = await confirmRegistration(STUDENT, ["MTH2030", "APT2030", "SWE3020", "FRN1000", "SOC2201", "IST3020"].map((c) => section[c]));
    assert.equal(r.ok === false && r.reason, "credit_limit");
    const after = await one<{ n: number }>(sql`SELECT count(*)::int AS n FROM enrollments WHERE student_id = ${STUDENT}`);
    assert.equal(after.n, before.n);
  });

  test("a full section is refused", async () => {
    await db.execute(sql`
      INSERT INTO student_placements (student_id, placement_test_id, method) SELECT ${OTHER}, id, 'exam' FROM placement_tests`);
    await db.execute(sql`
      INSERT INTO prior_credits (student_id, module_id, grade)
      SELECT ${OTHER}, pm.module_id, 'A' FROM programme_modules pm
      WHERE pm.programme_id = ${programmeId} AND pm.recommended_year = 1 AND pm.is_required`);
    assert.deepEqual(await confirmRegistration(OTHER, [section.CMS3700_full]), { ok: true });
    const r = await confirmRegistration(STUDENT, [section.CMS3700_full]);
    assert.equal(r.ok === false && r.reason, "section_full");
  });

  test("registration outside the window is refused", async () => {
    const r = await confirmRegistration(STUDENT, [section.closed]);
    assert.equal(r.ok === false && r.reason, "registration_closed");
  });

  test("two failed attempts need the dean (no third registration)", async () => {
    await db.execute(sql`INSERT INTO prior_credits (student_id, module_id, grade) SELECT ${STUDENT}, id, 'F' FROM modules WHERE code = 'FRN1000'`);
    await db.execute(sql`INSERT INTO enrollments (student_id, section_id, grade) VALUES (${STUDENT}, ${section.frn_old}, 'F')`);
    const r = await confirmRegistration(STUDENT, [section.FRN1000]);
    assert.equal(r.ok === false && r.reason, "attempt_limit");
  });

  test("an in-progress module shows as in progress, then completed once graded", async () => {
    // Registered last month in the current term (back-filled with a grade-less row as an admin would).
    await db.execute(sql`DELETE FROM enrollments WHERE student_id = ${STUDENT} AND section_id = ${section.APT2080}`);
    await db.execute(sql`INSERT INTO enrollments (student_id, section_id) VALUES (${STUDENT}, ${section.apt2080_now})`);
    let mods = Object.fromEntries((await getStudentModules(STUDENT)).map((m) => [m.code, m]));
    assert.equal(mods.APT2080.state, "in_progress");
    assert.equal((await getCreditSummary(STUDENT)).inProgress, 3);

    await db.execute(sql`UPDATE enrollments SET grade = 'A' WHERE student_id = ${STUDENT} AND section_id = ${section.apt2080_now}`);
    mods = Object.fromEntries((await getStudentModules(STUDENT)).map((m) => [m.code, m]));
    assert.equal(mods.APT2080.state, "completed");
    assert.equal(mods.SWE2030.state, "ready"); // unlocked by APT2080
    const terms = await getCreditsByTerm(STUDENT);
    assert.deepEqual(terms, [
      { label: "Before CoursePath", credits: 45, inProgress: false },
      { label: "Fall 2091", credits: 3, inProgress: false },
    ]);
  });
});

describe("security", () => {
  test("Row Level Security is on for every table", async () => {
    const r = await one<{ off: string[] }>(sql`
      SELECT coalesce(array_agg(relname), '{}') AS off FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity`);
    assert.deepEqual(r.off, []);
  });
});
