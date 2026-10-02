import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { LandingPage } from "@/components/landing/LandingPage";
import { getSessionUser, homeFor } from "@/lib/auth";

export const metadata: Metadata = { title: "Create account | CoursePath" };

// A direct visit, refresh or redirect shows the landing page with the pop-up
// already open. There is no separate full-page design.
export default async function SignPage() {
  const user = await getSessionUser();
  if (user) redirect(homeFor(user));
  return (
    <>
      <LandingPage />
      <AuthDialog initialMode="sign-up" />
    </>
  );
}
