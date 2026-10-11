"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as auth from "@/lib/auth";
import { saveModule, saveRegistration } from "@/lib/data";
import { moduleSchema, profileSchema, signInSchema, signUpSchema } from "@/lib/schemas";
import type { DraftItem } from "@/lib/types";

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

export async function completeProfileAction(values: unknown) {
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { ok: false as const };
  const user = await auth.completeProfile({ ...parsed.data, year: Number(parsed.data.year) });
  if (!user) redirect("/sign-in");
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
