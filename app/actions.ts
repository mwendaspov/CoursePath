"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as auth from "@/lib/auth";
import { randomInt } from "node:crypto";
import {
  createStudentProfile,
  deletePrerequisite,
  deleteSection,
  deleteTerm,
  getStudentDetail,
  savePrerequisite,
  saveModule,
  saveRegistration,
  saveSection,
  saveTerm,
} from "@/lib/data";
import {
  forgotPasswordSchema,
  moduleSchema,
  prerequisiteSchema,
  profileSchema,
  resetPasswordSchema,
  sectionSchema,
  signInSchema,
  signUpSchema,
  termSchema,
} from "@/lib/schemas";
import type { AdminTerm, DraftItem } from "@/lib/types";

export async function signInAction(values: unknown, next?: string) {
  const parsed = signInSchema.safeParse(values);
  if (!parsed.success) return { ok: false as const };
  const user = await auth.signInWithPassword(parsed.data.email, parsed.data.password);
  if (!user) return { ok: false as const };
  return { ok: true as const, redirectTo: auth.landingFor(user, next) };
}

/** Google's sign-in URL for the browser to go to, or a message when Google isn't set up. */
export async function googleAction(next?: string) {
  const url = await auth.signInWithGoogle(next);
  if (!url) return { ok: false as const, message: "Google sign-in isn't set up yet. Use your USIU email and a password instead." };
  return { ok: true as const, url };
}

export async function signUpAction(values: unknown) {
  const parsed = signUpSchema.safeParse(values);
  if (!parsed.success) return { ok: false as const, message: null };
  const result = await auth.signUp(parsed.data);
  if (!result.ok) return { ok: false as const, message: result.message };
  return { ok: true as const, redirectTo: "/welcome" };
}

/** /welcome: saves the student, their completed modules and their placements. */
export async function completeProfileAction(values: unknown) {
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { ok: false as const, field: null, message: "Check the highlighted fields and try again." };
  const user = await auth.getSessionUser();
  if (!user) redirect("/sign-in?next=/welcome");
  if (user.role !== "student") redirect(auth.homeFor(user));
  const v = parsed.data;
  const result = await createStudentProfile({
    userId: user.id,
    studentNumber: v.studentId,
    programme: v.programme,
    completed: v.completed.filter((c) => c.ticked).map(({ code, grade }) => ({ code, grade })),
    placements: Object.entries(v.placements).flatMap(([subject, method]) => (method ? [{ subject, method }] : [])),
  });
  if (!result.ok) return result;
  revalidatePath("/", "layout");
  return { ok: true as const, redirectTo: "/dashboard" };
}

/** Always reports success, whether or not the email has an account. */
export async function forgotPasswordAction(values: unknown) {
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) return { ok: false as const };
  await auth.requestPasswordReset(parsed.data.email);
  return { ok: true as const };
}

export async function resetPasswordAction(values: unknown, token: string) {
  const parsed = resetPasswordSchema.safeParse(values);
  if (!parsed.success || !token) return { ok: false as const, expired: false };
  return auth.resetPassword(token, parsed.data.password);
}

export async function signOutAction() {
  await auth.signOut();
  redirect("/");
}

export async function confirmRegistrationAction(items: DraftItem[]) {
  const result = await saveRegistration(items);
  // Registered modules leave the "ready" list and show on the map and dashboard.
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

const badForm = { ok: false as const, field: null, message: "Check the highlighted fields and try again." };

export async function saveTermAction(values: unknown, id: number | null) {
  await auth.requireAdmin();
  const parsed = termSchema.safeParse(values);
  if (!parsed.success) return badForm;
  const v = parsed.data;
  const result = await saveTerm({ ...v, id, season: v.season as AdminTerm["season"], year: Number(v.year) });
  // Terms decide the registration window and the plan, so every screen re-reads them.
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function deleteTermAction(id: number) {
  await auth.requireAdmin();
  const result = await deleteTerm(id);
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function saveSectionAction(values: unknown, id: number | null) {
  await auth.requireAdmin();
  const parsed = sectionSchema.safeParse(values);
  if (!parsed.success) return badForm;
  const v = parsed.data;
  const result = await saveSection({
    id,
    termId: Number(v.termId),
    module: v.module,
    code: v.code.toUpperCase(),
    capacity: Number(v.capacity),
    instructor: v.instructor,
    meetings: v.meetings.map((m) => ({ ...m, weekday: Number(m.weekday) })),
  });
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function deleteSectionAction(id: number) {
  await auth.requireAdmin();
  const result = await deleteSection(id);
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function saveModuleAction(values: unknown) {
  await auth.requireAdmin();
  const parsed = moduleSchema.safeParse(values);
  if (!parsed.success) return { ok: false as const, loops: [] };
  const v = parsed.data;
  return saveModule({
    code: v.code,
    title: v.title,
    credits: Number(v.credits),
    year: Number(v.year) as 1 | 2 | 3 | 4,
    prerequisites: v.prerequisites,
  });
}

export async function savePrerequisiteAction(values: unknown, isNew: boolean) {
  await auth.requireAdmin();
  const parsed = prerequisiteSchema.safeParse(values);
  if (!parsed.success) return badForm;
  const v = parsed.data;
  const result = await savePrerequisite({ module: v.module, needs: v.needs, minGrade: v.minGrade || null, isNew });
  // Prerequisites decide every student's map, so every screen re-reads them.
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function deletePrerequisiteAction(module: string, needs: string) {
  await auth.requireAdmin();
  const result = await deletePrerequisite(module, needs);
  revalidatePath("/", "layout");
  return result;
}

export async function studentDetailAction(id: string) {
  await auth.requireAdmin();
  return getStudentDetail(id);
}

// No 0/O or 1/l/I, so it can be read out over the phone.
const READABLE = "abcdefghjkmnpqrstuvwxyz23456789";

/** Gives a student a temporary password (shown to the admin once) and signs them out everywhere. */
export async function resetStudentPasswordAction(id: string) {
  await auth.requireAdmin();
  const groups = Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => READABLE[randomInt(READABLE.length)]).join(""));
  const password = groups.join("-");
  await auth.setTemporaryPassword(id, password);
  return { ok: true as const, password };
}
