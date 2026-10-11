/**
 * Read and write functions the app's lib/data.ts calls. Server-only.
 * Every rule that matters (prerequisites, grades, standing, loops) is enforced in the
 * database too; these functions surface the same rules as friendly messages.
 */
import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "./index";
import * as s from "./schema";
import { criticalPath, findLoops, topoSort } from "../graph";
import type { ModuleState as UiState } from "../types";

type Edge = { from: string; to: string }; // from = prerequisite, to = the module that needs it

/** USIU-A's per-term credit cap isn't on the advising form. 18 is CoursePath's working figure. */
export const MAX_TERM_CREDITS = 18;

export type ModuleState = "completed" | "in_progress" | "registered" | "ready" | "locked";
export type Blocker = { reason: string; message: string };

// ─── Catalogue and graph ────────────────────────────────────────────────────

export async function getProgrammeGraph(programmeId: number) {
  const nodes = await db
    .select({
      code: s.modules.code,
      title: s.modules.title,
      credits: s.modules.credits,
      category: s.requirementCategories.code,
      isRequired: s.programmeModules.isRequired,
      year: s.programmeModules.recommendedYear,
      semester: s.programmeModules.recommendedSemester,
    })
    .from(s.programmeModules)
    .innerJoin(s.modules, eq(s.modules.id, s.programmeModules.moduleId))
    .innerJoin(s.requirementCategories, eq(s.requirementCategories.id, s.programmeModules.categoryId))
    .where(eq(s.programmeModules.programmeId, programmeId))
    .orderBy(s.programmeModules.recommendedYear, s.programmeModules.recommendedSemester, s.modules.code);

  const edges = await db.execute<Edge & { minGrade: string | null }>(sql`
    SELECT pm.code AS "from", m.code AS "to", p.min_grade AS "minGrade"
    FROM prerequisites p
    JOIN modules m  ON m.id  = p.module_id
    JOIN modules pm ON pm.id = p.prerequisite_module_id
    JOIN programme_modules x ON x.module_id = p.module_id AND x.programme_id = ${programmeId}
  `);

  // The shape lib/graph.ts works with: each module and its direct prerequisites.
  const graph = nodes.map((n) => ({
    code: n.code,
    prerequisites: edges.filter((e) => e.to === n.code).map((e) => e.from),
  }));
  const { level } = topoSort(graph);
  // Programme-wide critical path: count every module, as if nothing were done yet.
  const everyModule = new Map<string, UiState>(graph.map((m) => [m.code, "locked"]));
  return {
    nodes: nodes.map((n, i) => ({ ...n, prerequisites: graph[i].prerequisites, depth: (level.get(n.code) ?? 0) + 1 })),
    edges: [...edges],
    critical: criticalPath(graph, everyModule),
  };
}

/** A module's full prerequisite chain in one query (recursive CTE). depth 1 = direct prerequisite. */
export async function getPrerequisiteChain(moduleCode: string) {
  return db.execute<{ code: string; title: string; depth: number; minGrade: string | null }>(sql`
    WITH RECURSIVE chain AS (
      SELECT p.prerequisite_module_id AS module_id, p.min_grade, 1 AS depth
      FROM prerequisites p
      JOIN modules m ON m.id = p.module_id
      WHERE m.code = ${moduleCode}
      UNION
      SELECT p.prerequisite_module_id, p.min_grade, c.depth + 1
      FROM prerequisites p
      JOIN chain c ON p.module_id = c.module_id
    )
    SELECT m.code, m.title, min(c.depth)::int AS depth, max(c.min_grade) AS "minGrade"
    FROM chain c JOIN modules m ON m.id = c.module_id
    GROUP BY m.code, m.title
    ORDER BY depth DESC, m.code
  `);
}

// ─── A student's view ───────────────────────────────────────────────────────

/** Every module in the student's programme with its state and, if locked, the reasons. */
export async function getStudentModules(studentId: string) {
  const rows = await db.execute<{
    code: string;
    title: string;
    credits: number;
    category: string;
    isRequired: boolean;
    year: number;
    semester: number;
    state: ModuleState;
    blockers: Blocker[];
  }>(sql`
    WITH st AS (SELECT programme_id FROM students WHERE user_id = ${studentId}),
    passed AS (SELECT * FROM student_passed_modules(${studentId})),
    open_reg AS (
      SELECT s.module_id, t.starts_on
      FROM enrollments e
      JOIN sections s ON s.id = e.section_id
      JOIN terms t ON t.id = s.term_id
      WHERE e.student_id = ${studentId} AND e.status = 'registered' AND e.grade IS NULL
    )
    SELECT m.code, m.title, m.credits, rc.code AS category,
           pm.is_required AS "isRequired", pm.recommended_year AS year, pm.recommended_semester AS semester,
           CASE
             WHEN p.module_id IS NOT NULL THEN 'completed'
             WHEN r.module_id IS NOT NULL AND current_date >= r.starts_on THEN 'in_progress'
             WHEN r.module_id IS NOT NULL THEN 'registered'
             WHEN b.blockers IS NULL THEN 'ready'
             ELSE 'locked'
           END AS state,
           coalesce(b.blockers, '[]'::json) AS blockers
    FROM st
    JOIN programme_modules pm ON pm.programme_id = st.programme_id
    JOIN modules m ON m.id = pm.module_id
    JOIN requirement_categories rc ON rc.id = pm.category_id
    LEFT JOIN passed p ON p.module_id = m.id
    LEFT JOIN open_reg r ON r.module_id = m.id
    LEFT JOIN LATERAL (
      SELECT json_agg(json_build_object('reason', x.reason, 'message', x.message)) AS blockers
      FROM module_blockers(${studentId}, m.id) x
    ) b ON true
    ORDER BY pm.recommended_year, pm.recommended_semester, m.code
  `);
  return [...rows];
}

/** Credit report: per category (capped at what the category needs), totals and class level. */
export async function getCreditSummary(studentId: string) {
  const categories = await db.execute<{
    code: string;
    name: string;
    required: number;
    earned: number;
    inProgress: number;
  }>(sql`
    WITH passed AS (SELECT module_id FROM student_passed_modules(${studentId})),
    open_reg AS (
      SELECT DISTINCT s.module_id FROM enrollments e JOIN sections s ON s.id = e.section_id
      WHERE e.student_id = ${studentId} AND e.status = 'registered' AND e.grade IS NULL
    ),
    per_cat AS (
      SELECT rc.id, rc.code, rc.name, pr.credits_required AS required,
             coalesce(sum(m.credits) FILTER (WHERE p.module_id IS NOT NULL), 0) AS raw_earned,
             coalesce(sum(m.credits) FILTER (WHERE r.module_id IS NOT NULL), 0) AS raw_in_progress
      FROM students st
      JOIN programme_requirements pr ON pr.programme_id = st.programme_id
      JOIN requirement_categories rc ON rc.id = pr.category_id
      LEFT JOIN programme_modules pm ON pm.programme_id = st.programme_id AND pm.category_id = pr.category_id
      LEFT JOIN modules m ON m.id = pm.module_id
      LEFT JOIN passed p ON p.module_id = m.id
      LEFT JOIN open_reg r ON r.module_id = m.id
      WHERE st.user_id = ${studentId}
      GROUP BY rc.id, rc.code, rc.name, pr.credits_required
    )
    SELECT code, name, required,
           least(raw_earned, required)::int AS earned,
           least(raw_in_progress, required - least(raw_earned, required))::int AS "inProgress"
    FROM per_cat ORDER BY id
  `);

  const [standing] = await db.execute<{ unitsCompleted: number; classLevel: string }>(sql`
    SELECT student_units_completed(${studentId}) AS "unitsCompleted",
           student_class_level(${studentId}) AS "classLevel"
  `);

  const required = categories.reduce((a, c) => a + c.required, 0);
  const completed = categories.reduce((a, c) => a + c.earned, 0);
  const inProgress = categories.reduce((a, c) => a + c.inProgress, 0);
  return {
    categories: [...categories],
    required,
    completed,
    inProgress,
    remaining: required - completed - inProgress,
    ...standing,
  };
}

/** Credits earned per term, for the bar chart. Prior credits come first as "Before CoursePath". */
export async function getCreditsByTerm(studentId: string) {
  const rows = await db.execute<{ label: string; credits: number; inProgress: boolean }>(sql`
    SELECT 'Before CoursePath' AS label, coalesce(sum(m.credits), 0)::int AS credits,
           false AS "inProgress", 0 AS sort_year, 0 AS sort_season
    FROM prior_credits pc
    JOIN grades g ON g.code = pc.grade AND g.is_pass
    JOIN modules m ON m.id = pc.module_id
    WHERE pc.student_id = ${studentId}
    HAVING count(*) > 0
    UNION ALL
    SELECT initcap(t.season::text) || ' ' || t.year,
           sum(m.credits)::int,
           bool_or(e.grade IS NULL),
           t.year,
           CASE t.season WHEN 'spring' THEN 1 WHEN 'summer' THEN 2 ELSE 3 END
    FROM enrollments e
    JOIN sections s ON s.id = e.section_id
    JOIN terms t ON t.id = s.term_id
    JOIN modules m ON m.id = s.module_id
    LEFT JOIN grades g ON g.code = e.grade
    WHERE e.student_id = ${studentId} AND e.status = 'registered'
      AND (g.is_pass OR e.grade IS NULL)
      AND t.starts_on <= current_date
    GROUP BY t.id, t.season, t.year
    ORDER BY sort_year, sort_season
  `);
  return rows.map(({ label, credits, inProgress }) => ({ label, credits, inProgress }));
}

/** The student's weekly timetable for a term. */
export async function getTimetable(studentId: string, termId: number) {
  return db
    .select({
      code: s.modules.code,
      title: s.modules.title,
      section: s.sections.code,
      weekday: s.sectionMeetings.weekday,
      startsAt: s.sectionMeetings.startsAt,
      endsAt: s.sectionMeetings.endsAt,
      room: s.sectionMeetings.room,
    })
    .from(s.enrollments)
    .innerJoin(s.sections, eq(s.sections.id, s.enrollments.sectionId))
    .innerJoin(s.modules, eq(s.modules.id, s.sections.moduleId))
    .innerJoin(s.sectionMeetings, eq(s.sectionMeetings.sectionId, s.sections.id))
    .where(
      and(
        eq(s.enrollments.studentId, studentId),
        eq(s.enrollments.status, "registered"),
        eq(s.sections.termId, termId),
      ),
    )
    .orderBy(s.sectionMeetings.weekday, s.sectionMeetings.startsAt);
}

// ─── Writes ─────────────────────────────────────────────────────────────────

type RuleError = { ok: false; reason: string; message: string };

/** Turns a rule violation raised by a trigger (SQLSTATE P0001) into a message for the UI. */
function asRuleError(err: unknown): RuleError | null {
  const pg = (err as { cause?: unknown })?.cause ?? err;
  const e = pg as { code?: string; detail?: string; message?: string };
  return e?.code === "P0001" ? { ok: false, reason: e.detail ?? "rule", message: e.message ?? "" } : null;
}

/**
 * "Confirm registration": registers every chosen section in one transaction.
 * Either all succeed or none do. The first rule that fails is returned.
 */
export async function confirmRegistration(studentId: string, sectionIds: number[]) {
  if (!sectionIds.length) return { ok: false as const, reason: "empty", message: "Choose at least one module." };
  try {
    await db.transaction(async (tx) => {
      const [{ credits }] = await tx.execute<{ credits: number }>(sql`
        WITH chosen AS (SELECT unnest(ARRAY[${sql.join(sectionIds.map((id) => sql`${id}`), sql`, `)}]::int[]) AS id),
        terms_chosen AS (SELECT DISTINCT s.term_id FROM sections s JOIN chosen c ON c.id = s.id)
        SELECT coalesce(sum(m.credits), 0)::int AS credits
        FROM sections s JOIN modules m ON m.id = s.module_id
        WHERE s.term_id IN (SELECT term_id FROM terms_chosen)
          AND (s.id IN (SELECT id FROM chosen)
               OR s.id IN (SELECT section_id FROM enrollments
                           WHERE student_id = ${studentId} AND status = 'registered' AND grade IS NULL))
      `);
      if (credits > MAX_TERM_CREDITS) {
        throw Object.assign(new Error(`That's ${credits} credits. The limit is ${MAX_TERM_CREDITS} a term.`), {
          code: "P0001",
          detail: "credit_limit",
        });
      }
      for (const sectionId of sectionIds) {
        await tx.insert(s.enrollments).values({ studentId, sectionId });
      }
    });
    return { ok: true as const };
  } catch (err) {
    const rule = asRuleError(err);
    if (rule) return rule;
    throw err;
  }
}

/** Admin: add "module needs prereq". Checks for a loop with Kahn's algorithm (lib/graph.ts) first, then saves. */
export async function addPrerequisite(programmeId: number, moduleCode: string, prereqCode: string) {
  const { nodes } = await getProgrammeGraph(programmeId);
  const current = nodes.find((n) => n.code === moduleCode)?.prerequisites ?? [];
  const loops = findLoops(nodes, moduleCode, [...current, prereqCode]);
  if (loops.length) {
    return { ok: false as const, reason: "prerequisite_loop", loops, message: "This would create a loop." };
  }

  try {
    await db.execute(sql`
      INSERT INTO prerequisites (module_id, prerequisite_module_id)
      SELECT m.id, p.id FROM modules m, modules p WHERE m.code = ${moduleCode} AND p.code = ${prereqCode}
    `);
    return { ok: true as const };
  } catch (err) {
    const rule = asRuleError(err);
    if (rule) return { ...rule, loops: [] };
    throw err;
  }
}
