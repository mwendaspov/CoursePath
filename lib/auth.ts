import { cookies } from "next/headers";
import { SAMPLE_ADMIN, SAMPLE_PASSWORD, SAMPLE_STUDENT } from "./sample-data";
import type { SessionUser } from "./types";

// Sample-mode sign-in. A cookie holds the signed-in user so the screens can be
// clicked through end to end. Better Auth (email/password plus the Google
// provider) replaces this file; the function signatures stay the same.
// The cookie is unsigned and must never ship as real authentication.

export const SESSION_COOKIE = "cp_sample_session";

const SAMPLE_ACCOUNTS = [SAMPLE_STUDENT, SAMPLE_ADMIN];

export async function getSessionUser(): Promise<SessionUser | null> {
  const raw = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as SessionUser;
  } catch {
    return null;
  }
}

async function setSessionUser(user: SessionUser) {
  (await cookies()).set(SESSION_COOKIE, Buffer.from(JSON.stringify(user)).toString("base64url"), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
}

/** Admins go to the catalogue, students without a profile to /welcome, everyone else to the dashboard. */
export function homeFor(user: SessionUser): string {
  if (user.role === "admin") return "/admin/modules";
  if (!user.studentId || !user.programme) return "/welcome";
  return "/dashboard";
}

export async function signInWithPassword(email: string, password: string): Promise<SessionUser | null> {
  const user = SAMPLE_ACCOUNTS.find((u) => u.email === email.trim().toLowerCase());
  if (!user || password !== SAMPLE_PASSWORD) return null;
  await setSessionUser(user);
  return user;
}

/** Stand-in for the Google provider: signs in as the sample student. */
export async function signInWithGoogle(intent: "sign-in" | "sign-up"): Promise<SessionUser> {
  const user: SessionUser =
    intent === "sign-up" ? { ...SAMPLE_STUDENT, studentId: null, programme: null, year: null } : SAMPLE_STUDENT;
  await setSessionUser(user);
  return user;
}

export async function signUp(input: { name: string; email: string; password: string }): Promise<SessionUser> {
  const user: SessionUser = {
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    role: "student",
    studentId: null,
    programme: null,
    year: null,
  };
  await setSessionUser(user);
  return user;
}

/** Marks the session's profile complete once /welcome has saved the student. Class level replaces year of study. */
export async function completeProfile(input: { studentId: string; programme: string }) {
  const user = await getSessionUser();
  if (!user) return null;
  const next = { ...user, studentId: input.studentId.trim(), programme: input.programme, year: null };
  await setSessionUser(next);
  return next;
}

export async function signOut() {
  (await cookies()).delete(SESSION_COOKIE);
}
