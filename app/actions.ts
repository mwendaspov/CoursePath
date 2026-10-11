"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as auth from "@/lib/auth";
import { createStudentProfile, deleteSection, deleteTerm, saveModule, saveRegistration, saveSection, saveTerm } from "@/lib/data";
import { moduleSchema, profileSchema, sectionSchema, signInSchema, signUpSchema, termSchema } from "@/lib/schemas";
import type { AdminTerm, DraftItem } from "@/lib/types";

/** Only same-site paths, so `?next=` can't send people elsewhere. */
function safeNext(next: string | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

function landingFor(user: Awaited<ReturnType<typeof auth.signUp>>, next?: string) {
  const home = auth.homeFor(user);
  // A half-finished profile always goes to /welcome first.
  return home === "/welcome" ? home : (safeNext(next) ?? home);
}

export async function signInAction(values: unknown, next?: string) {
  const parsed = signInSchema.safeParse(values);
  if (!parsed.success) return { ok: false as const };
  const user = await auth.signInWithPassword(parsed.data.email, parsed.data.password);
  if (!user) return { ok: false as const };
  return { ok: true as const, redirectTo: landingFor(user, next) };
}

export async function googleAction(intent: "sign-in" | "sign-up", next?: string) {
  const user = await auth.signInWithGoogle(intent);
  return { redirectTo: landingFor(user, next) };
}

export async function signUpAction(values: unknown) {
  const parsed = signUpSchema.safeParse(values);
  if (!parsed.success) return { ok: false as const };
  await auth.signUp(parsed.data);
  return { ok: true as const, redirectTo: "/welcome" };
}

/** /welcome: saves the student, their completed modules and placements, then marks the session's profile complete. */
export async function completeProfileAction(values: unknown) {
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { ok: false as const, field: null, message: "Check the highlighted fields and try again." };
  const user = await auth.getSessionUser();
  if (!user) redirect("/sign-in?next=/welcome");
  const v = parsed.data;
  const result = await createStudentProfile({
    name: user.name,
    email: user.email,
    studentNumber: v.studentId,
    programme: v.programme,
    completed: v.completed.filter((c) => c.ticked).map(({ code, grade }) => ({ code, grade })),
    placements: Object.entries(v.placements).flatMap(([subject, method]) => (method ? [{ subject, method }] : [])),
  });
  if (!result.ok) return result;
  await auth.completeProfile({ studentId: v.studentId, programme: result.programme });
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

async function requireAdmin() {
  const user = await auth.getSessionUser();
  if (user?.role !== "admin") redirect("/sign-in?next=/admin/modules");
}

const badForm = { ok: false as const, field: null, message: "Check the highlighted fields and try again." };

export async function saveTermAction(values: unknown, id: number | null) {
  await requireAdmin();
  const parsed = termSchema.safeParse(values);
  if (!parsed.success) return badForm;
  const v = parsed.data;
  const result = await saveTerm({ ...v, id, season: v.season as AdminTerm["season"], year: Number(v.year) });
  // Terms decide the registration window and the plan, so every screen re-reads them.
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function deleteTermAction(id: number) {
  await requireAdmin();
  const result = await deleteTerm(id);
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function saveSectionAction(values: unknown, id: number | null) {
  await requireAdmin();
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
  await requireAdmin();
  const result = await deleteSection(id);
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function saveModuleAction(values: unknown) {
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
