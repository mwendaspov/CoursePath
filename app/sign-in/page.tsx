import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { LandingPage } from "@/components/landing/LandingPage";
import { getSessionUser, landingFor } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in | CoursePath" };

/** Google sends refused sign-ins back here as ?error=… */
function googleError(code: string | undefined) {
  if (!code) return undefined;
  if (code === "usiu_email_only") return "Use your USIU Google account. Other Google accounts can't sign in to CoursePath.";
  return "Google sign-in didn't finish. Try again, or sign in with your email.";
}

// A direct visit, refresh, redirect or the return from Google shows the landing
// page with the pop-up already open. There is no separate full-page design.
export default async function SignPage({ searchParams }: PageProps<"/sign-in">) {
  const { next, error } = await searchParams;
  const user = await getSessionUser();
  if (user) redirect(landingFor(user, typeof next === "string" ? next : null));
  return (
    <>
      <LandingPage />
      <AuthDialog initialMode="sign-in" notice={googleError(typeof error === "string" ? error : undefined)} />
    </>
  );
}
