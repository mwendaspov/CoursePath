import { AuthDialog } from "@/components/auth/AuthDialog";

// Opened from a link on the landing page: the pop-up sits over the page you were on.
export default function SignInModal() {
  return <AuthDialog initialMode="sign-in" intercepted />;
}
