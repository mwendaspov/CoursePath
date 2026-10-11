/**
 * DEV ONLY, until Meeting 4 wires sign-in. Creates the sample student (Wanjiru Kamau, 667812)
 * with a realistic history, and prints the user ID to put in .env as DEV_STUDENT_ID.
 * Safe to run more than once. Remove this script and DEV_STUDENT_ID in Meeting 4.
 *
 *   npm run db:dev-student
 *
 * History: passed the three placement exams, every required Year 1 module (with a C- in
 * ENG 1106, so ENG 2206 stays locked by the grade rule), the Year 2 modules that don't need
 * ENG 2206, and French I. That makes her a Junior, short of the Senior standing SWE 4900 needs.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "../lib/db";

const EMAIL = "wkamau@usiu.ac.ke";
const GRADES = ["A", "B+", "A-", "B", "B+", "A", "B-"];

async function main() {
  const [existing] = await db.execute<{ id: string }>(sql`SELECT id FROM "user" WHERE email = ${EMAIL}`);
  const id = existing?.id ?? randomUUID();

  await db.transaction(async (tx) => {
    await tx.execute(sql`
      INSERT INTO "user" (id, name, email, role) VALUES (${id}, 'Wanjiru Kamau', ${EMAIL}, 'student')
      ON CONFLICT (id) DO NOTHING`);
    await tx.execute(sql`
      INSERT INTO students (user_id, student_number, programme_id)
      SELECT ${id}, '667812', id FROM programmes WHERE code = 'SWE-UG23'
      ON CONFLICT (user_id) DO NOTHING`);
    await tx.execute(sql`
      INSERT INTO student_placements (student_id, placement_test_id, method)
      SELECT ${id}, id, 'exam' FROM placement_tests
      ON CONFLICT DO NOTHING`);

    const passed = await tx.execute<{ code: string }>(sql`
      SELECT m.code FROM programme_modules pm
      JOIN programmes p ON p.id = pm.programme_id AND p.code = 'SWE-UG23'
      JOIN modules m ON m.id = pm.module_id
      WHERE (pm.is_required AND pm.recommended_year IN (1, 2) AND m.code NOT IN ('ENG2206', 'APT2050'))
         OR m.code = 'FRN1000'
      ORDER BY pm.recommended_year, pm.recommended_semester, m.code`);
    for (const [i, { code }] of passed.entries()) {
      const grade = code === "ENG1106" ? "C-" : GRADES[i % GRADES.length];
      await tx.execute(sql`
        INSERT INTO prior_credits (student_id, module_id, grade)
        SELECT ${id}, id, ${grade} FROM modules WHERE code = ${code}
        ON CONFLICT DO NOTHING`);
    }
  });

  const [standing] = await db.execute<{ units: number; level: string }>(sql`
    SELECT student_units_completed(${id}) AS units, student_class_level(${id}) AS level`);
  console.log(`Dev student Wanjiru Kamau (667812): ${standing.units} units, ${standing.level}.`);
  console.log(`DEV_STUDENT_ID=${id}`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
