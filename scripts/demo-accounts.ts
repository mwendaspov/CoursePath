/**
 * Creates the two demo accounts as real Better Auth logins (password: routeplanner).
 * Safe to run more than once; it resets both passwords.
 *
 *   npm run db:demo-accounts
 *
 * - Wanjiru Kamau (wkamau@usiu.ac.ke, student 667812). History: passed the three placement
 *   exams, every required Year 1 module (with a C- in ENG 1106, so ENG 2206 stays locked by
 *   the grade rule), the Year 2 modules that don't need ENG 2206, and French I. That makes
 *   her a Junior, short of the Senior standing SWE 4900 needs.
 * - Achieng Odhiambo (aodhiambo@usiu.ac.ke), department admin.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { sql } from "drizzle-orm";
import { db } from "../lib/db";

const PASSWORD = "routeplanner";
const STUDENT = { name: "Wanjiru Kamau", email: "wkamau@usiu.ac.ke", role: "student" };
const ADMIN = { name: "Achieng Odhiambo", email: "aodhiambo@usiu.ac.ke", role: "admin" };
const GRADES = ["A", "B+", "A-", "B", "B+", "A", "B-"];

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** The user row plus the "credential" account Better Auth checks the password against. */
async function upsertLogin(tx: Tx, person: typeof STUDENT, hash: string) {
  const [existing] = await tx.execute<{ id: string }>(sql`SELECT id FROM "user" WHERE email = ${person.email}`);
  const id = existing?.id ?? randomUUID();
  await tx.execute(sql`
    INSERT INTO "user" (id, name, email, email_verified, role) VALUES (${id}, ${person.name}, ${person.email}, true, ${person.role})
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, role = EXCLUDED.role`);
  const updated = await tx.execute(sql`
    UPDATE account SET password = ${hash}, updated_at = now() WHERE user_id = ${id} AND provider_id = 'credential' RETURNING id`);
  if (!updated.length) {
    await tx.execute(sql`
      INSERT INTO account (account_id, provider_id, user_id, password, updated_at) VALUES (${id}, 'credential', ${id}, ${hash}, now())`);
  }
  return id;
}

async function main() {
  const hash = await hashPassword(PASSWORD);
  let studentId = "";

  await db.transaction(async (tx) => {
    await upsertLogin(tx, ADMIN, hash);
    studentId = await upsertLogin(tx, STUDENT, hash);
    const id = studentId;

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
    SELECT student_units_completed(${studentId}) AS units, student_class_level(${studentId}) AS level`);
  console.log(`Student ${STUDENT.email} (667812): ${standing.units} units, ${standing.level}.`);
  console.log(`Admin   ${ADMIN.email}`);
  console.log(`Password for both: ${PASSWORD}`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
