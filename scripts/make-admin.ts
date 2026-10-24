/**
 * Makes an existing account a department admin. The person signs up first (by email or
 * Google), then:
 *
 *   npm run auth:make-admin -- someone@usiu.ac.ke
 *
 * Accounts with a student profile can't be admins (the database refuses student
 * profiles on admin accounts, and this keeps it the other way round too).
 */
import "dotenv/config";
import { sql } from "drizzle-orm";
import { db } from "../lib/db";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error("Give the account's email: npm run auth:make-admin -- someone@usiu.ac.ke");

  const [user] = await db.execute<{ id: string; role: string; student: boolean }>(sql`
    SELECT u.id, u.role, EXISTS (SELECT 1 FROM students s WHERE s.user_id = u.id) AS student
    FROM "user" u WHERE u.email = ${email}`);
  if (!user) throw new Error(`No account for ${email}. They need to sign up first.`);
  if (user.student) throw new Error(`${email} has a student profile, so it can't be an admin account.`);

  await db.execute(sql`UPDATE "user" SET role = 'admin' WHERE id = ${user.id}`);
  // Sign them out everywhere so their next sign-in lands on the admin pages.
  await db.execute(sql`DELETE FROM session WHERE user_id = ${user.id}`);
  console.log(`${email} is now an admin.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
