import type { Metadata } from "next";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { LandingPage } from "@/components/landing/LandingPage";

export const metadata: Metadata = { title: "Reset your password | CoursePath" };

// Where the emailed link lands. Better Auth checks the link first and passes the
// token on, or ?error=INVALID_TOKEN when it has expired or was already used.
// Like sign-in, it's the landing page with the pop-up open.
export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token, error } = await searchParams;
  const valid = typeof token === "string" && token && !error;
  return (
    <>
      <LandingPage />
      {valid ? (
        <AuthDialog initialMode="reset" token={token} />
      ) : (
        <AuthDialog initialMode="forgot" notice="That reset link has expired or was already used. Send yourself a new one." />
      )}
    </>
  );
}
