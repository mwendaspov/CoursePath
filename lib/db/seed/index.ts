/**
 * Seeds reference data only: grades, class levels, placement exams, categories,
 * and the SWE UG23 catalogue (programme, modules, prerequisites).
 * No students, terms or enrolments. Safe to run more than once.
 *
 *   npm run db:seed
 */
import "dotenv/config";
import { sql } from "drizzle-orm";
import { db } from "../index";
import * as s from "../schema";
import * as cat from "./catalogue";

async function main() {
  await db.transaction(async (tx) => {
    await tx.insert(s.grades).values([...cat.grades]).onConflictDoNothing();
    await tx.insert(s.classLevels).values([...cat.classLevels]).onConflictDoNothing();
    await tx.insert(s.placementTests).values([...cat.placementTests]).onConflictDoNothing();
    await tx
      .insert(s.requirementCategories)
      .values(cat.categories.map(({ code, name }) => ({ code, name })))
      .onConflictDoNothing();

    await tx.insert(s.programmes).values(cat.programme).onConflictDoNothing();
    const [programme] = await tx
      .select({ id: s.programmes.id })
      .from(s.programmes)
      .where(sql`${s.programmes.code} = ${cat.programme.code}`);

    const categoryId = new Map(
      (await tx.select().from(s.requirementCategories)).map((c) => [c.code, c.id]),
    );
    await tx
      .insert(s.programmeRequirements)
      .values(
        cat.categories.map((c) => ({
          programmeId: programme.id,
          categoryId: categoryId.get(c.code)!,
          creditsRequired: c.credits,
        })),
      )
      .onConflictDoNothing();

    const placementId = new Map((await tx.select().from(s.placementTests)).map((p) => [p.subject, p.id]));
    const levelId = new Map((await tx.select().from(s.classLevels)).map((l) => [l.code, l.id]));
    await tx
      .insert(s.modules)
      .values(
        cat.modules.map((m) => ({
          code: m.code,
          title: m.title,
          credits: m.credits,
          placementTestId: m.placement ? placementId.get(m.placement)! : null,
          minClassLevelId: m.minLevel ? levelId.get(m.minLevel)! : null,
        })),
      )
      .onConflictDoNothing();

    const moduleId = new Map((await tx.select({ id: s.modules.id, code: s.modules.code }).from(s.modules)).map((m) => [m.code, m.id]));

    await tx
      .insert(s.programmeModules)
      .values(
        cat.programmeModules.map((pm) => ({
          programmeId: programme.id,
          moduleId: moduleId.get(pm.code)!,
          categoryId: categoryId.get(pm.category)!,
          isRequired: pm.isRequired,
          recommendedYear: pm.year,
          recommendedSemester: pm.semester,
        })),
      )
      .onConflictDoNothing();

    // One row at a time so the loop trigger checks each edge in order.
    for (const p of cat.prerequisites) {
      await tx
        .insert(s.prerequisites)
        .values({
          moduleId: moduleId.get(p.module)!,
          prerequisiteModuleId: moduleId.get(p.prereq)!,
          minGrade: p.minGrade ?? null,
        })
        .onConflictDoNothing();
    }
  });

  const [{ modules, prereqs, units }] = await db.execute<{ modules: number; prereqs: number; units: number }>(sql`
    SELECT (SELECT count(*) FROM modules)::int AS modules,
           (SELECT count(*) FROM prerequisites)::int AS prereqs,
           (SELECT sum(credits_required) FROM programme_requirements)::int AS units
  `);
  console.log(`Seeded ${modules} modules, ${prereqs} prerequisite links, ${units} units to graduate.`);
  for (const issue of cat.catalogueIssues) console.warn(`Catalogue note (${issue.kind}): ${issue.note}`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
