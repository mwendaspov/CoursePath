"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as auth from "@/lib/auth";
import { createStudentProfile, deleteSection, deleteTerm, saveModule, saveRegistration, saveSection, saveTerm } from "@/lib/data";
import { moduleSchema, profileSchema, sectionSchema, signInSchema, signUpSchema, termSchema } from "@/lib/schemas";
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
