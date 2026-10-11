/**
 * Better Auth server instance. Meeting 3 only needs it for the auth tables.
 * The sample sign-in in lib/auth.ts keeps working until Meeting 4 swaps its internals for this;
 * sign-in screens, Google and route protection are wired in Meeting 4.
 * After changing plugins here, run `npm run auth:generate`, then `npm run db:generate`.
 */
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { db } from "./db";
import * as schema from "./db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  advanced: { database: { generateId: "uuid" } },
  plugins: [
    admin({ defaultRole: "student", adminRoles: ["admin"] }),
    nextCookies(), // keep last
  ],
});
