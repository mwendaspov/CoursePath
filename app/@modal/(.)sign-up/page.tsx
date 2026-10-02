import { AuthDialog } from "@/components/auth/AuthDialog";

export default function SignUpModal() {
  return <AuthDialog initialMode="sign-up" intercepted />;
}
