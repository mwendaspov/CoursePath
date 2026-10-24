import "server-only";
import { APIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth, googleEnabled } from "./better-auth";
import { db } from "./db";
import * as s from "./db/schema";
import type { SessionUser } from "./types";

// The sign-in API the pages and actions call, backed by Better Auth
// (lib/better-auth.ts). Sessions live in Postgres; the cookie only holds a token.

/** The user's student number and programme, or nulls before /welcome. */
async function toSessionUser(user: { id: string; name: string; email: string; role?: string | null }): Promise<SessionUser> {
  const [profile] = await db
    .select({ number: s.students.studentNumber, programme: s.programmes.name })
    .from(s.students)
    .innerJoin(s.programmes, eq(s.programmes.id, s.students.programmeId))
    .where(eq(s.students.userId, user.id));
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role === "admin" ? "admin" : "student",
    studentId: profile?.number ?? null,
    programme: profile?.programme ?? null,
  };
}

/** The signed-in user, read once per request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  return session ? toSessionUser(session.user) : null;
});

/** Admins go to the catalogue, students without a profile to /welcome, everyone else to the dashboard. */
export function homeFor(user: SessionUser): string {
  if (user.role === "admin") return "/admin/modules";
  if (!user.studentId || !user.programme) return "/welcome";
  return "/dashboard";
}

// Layouts and pages render at the same time, so each page calls one of these
// before it starts loading anything; a layout's redirect alone would leave the
// page's loads running for someone who can't see them.

/** The signed-in student with a finished profile. Anyone else is sent where they belong. */
export async function requireStudent(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");
  if (homeFor(user) !== "/dashboard") redirect(homeFor(user));
  return user;
}

/** The signed-in admin. Anyone else is sent where they belong. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in?next=/admin/modules");
  if (user.role !== "admin") redirect(homeFor(user));
  return user;
}

/** Only same-site paths, so `?next=` can't send people elsewhere. */
function safeNext(next: string | null | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

/** Where to go after signing in. A half-finished profile always goes to /welcome first. */
export function landingFor(user: SessionUser, next?: string | null) {
  const home = homeFor(user);
  return home === "/welcome" ? home : (safeNext(next) ?? home);
}

export async function signInWithPassword(email: string, password: string): Promise<SessionUser | null> {
  try {
    const { user } = await auth.api.signInEmail({ body: { email: email.trim().toLowerCase(), password }, headers: await headers() });
    return toSessionUser(user);
  } catch (err) {
    if (err instanceof APIError) return null; // wrong password, unknown email or a banned account
    throw err;
  }
}

/**
 * Starts Google sign-in and returns Google's URL to send the browser to. Google
 * comes back to /sign-in, which sends the user on as landingFor() says; a refused
 * sign-in comes back as /sign-in?error=…. Null when Google isn't set up.
 */
export async function signInWithGoogle(next?: string): Promise<string | null> {
  if (!googleEnabled) return null;
  const back = safeNext(next);
  const result = await auth.api.signInSocial({
    body: {
      provider: "google",
      callbackURL: back ? `/sign-in?next=${encodeURIComponent(back)}` : "/sign-in",
      errorCallbackURL: "/sign-in",
    },
    headers: await headers(),
  });
  return result.url ?? null;
}

/** Creates the account and signs it in. Returns the reason when it's refused. */
export async function signUp(input: { name: string; email: string; password: string }): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await auth.api.signUpEmail({
      body: { name: input.name.trim(), email: input.email.trim().toLowerCase(), password: input.password },
      headers: await headers(),
    });
    return { ok: true };
  } catch (err) {
    if (!(err instanceof APIError)) throw err;
    const code = String(err.body?.code ?? "");
    return {
      ok: false,
      message: code.startsWith("USER_ALREADY_EXISTS")
        ? "An account with this email already exists. Sign in instead."
        : (err.body?.message ?? "We couldn't create your account. Try again."),
    };
  }
}

export async function signOut() {
  await auth.api.signOut({ headers: await headers() });
}

/**
 * Emails a reset link when the address has an account. Says nothing either way,
 * so the form can't be used to find out who has an account.
 */
export async function requestPasswordReset(email: string) {
  try {
    await auth.api.requestPasswordReset({ body: { email: email.trim().toLowerCase(), redirectTo: "/reset-password" }, headers: await headers() });
  } catch (err) {
    if (!(err instanceof APIError)) throw err;
  }
}

/** Sets the new password from the emailed link. Every other session for the account ends. */
export async function resetPassword(token: string, newPassword: string): Promise<{ ok: true } | { ok: false; expired: boolean }> {
  try {
    await auth.api.resetPassword({ body: { token, newPassword }, headers: await headers() });
    return { ok: true };
  } catch (err) {
    if (!(err instanceof APIError)) throw err;
    return { ok: false, expired: String(err.body?.code ?? "").includes("TOKEN") };
  }
}

/** Admin: gives a student a temporary password and signs them out everywhere. */
export async function setTemporaryPassword(userId: string, password: string) {
  const h = await headers();
  await auth.api.setUserPassword({ body: { userId, newPassword: password }, headers: h });
  await auth.api.revokeUserSessions({ body: { userId }, headers: h });
}
