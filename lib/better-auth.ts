/**
 * Better Auth server instance: USIU email/password, plus Google when its keys are in .env.
 * lib/auth.ts wraps it in the small API the pages and actions call.
 * After changing plugins here, run `npm run auth:generate`, then `npm run db:generate`.
 */
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { db } from "./db";
import * as schema from "./db/schema";
import { resetPasswordEmail, sendEmail } from "./email";

/** Only USIU accounts can sign up, by email or through Google. */
export const USIU_DOMAIN = "usiu.ac.ke";

const google =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET, prompt: "select_account" as const } }
    : {};

/** True when the Google keys are set, so the Google button can sign people in. */
export const googleEnabled = "google" in google;

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // The link in the email opens /reset-password; it works once, for an hour.
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail(resetPasswordEmail(user, url));
    },
  },
  socialProviders: google,
  user: {
    validateUserInfo: ({ user }) => {
      if (!user.email?.toLowerCase().endsWith(`@${USIU_DOMAIN}`)) {
        return { error: "usiu_email_only", errorDescription: "Use your USIU email." };
      }
    },
  },
  advanced: { database: { generateId: "uuid" } },
  plugins: [
    admin({ defaultRole: "student", adminRoles: ["admin"] }),
    nextCookies(), // keep last
  ],
});
