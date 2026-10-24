"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useForm, type FieldErrors } from "react-hook-form";
import { forgotPasswordAction, googleAction, resetPasswordAction, signInAction, signUpAction } from "@/app/actions";
import { ErrorSummary, shake } from "@/components/app/form";
import { AlertIcon, CheckIcon, GoogleG, LogoMark } from "@/components/app/icons";
import { Field, FieldError, inputClass, Label, PendingDots } from "@/components/app/ui";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  type ForgotPasswordValues,
  type ResetPasswordValues,
  type SignInValues,
  type SignUpValues,
} from "@/lib/schemas";
import { cn } from "@/lib/utils";

type Mode = "sign-in" | "sign-up" | "forgot" | "reset";
type Notice = { tone: "danger" | "success"; text: string };

const HEAD: Record<Mode, { title: string; sub: string; close: string }> = {
  "sign-in": { title: "Sign in to CoursePath", sub: "Pick up your route where you left it.", close: "Close sign in" },
  "sign-up": {
    title: "Map your degree",
    sub: "Create your account first. You'll add your student ID and programme on the next step.",
    close: "Close create account",
  },
  forgot: {
    title: "Reset your password",
    sub: "Enter the email you sign in with, and we'll send you a link to choose a new password.",
    close: "Close reset password",
  },
  reset: { title: "Choose a new password", sub: "You'll use it the next time you sign in.", close: "Close reset password" },
};

const CLOSE_MS = 150;

/**
 * Sign-in and create-account pop-up. `intercepted` is true when it opened
 * from a link (the @modal slot); closing then goes back to the page
 * underneath. A direct visit closes to `/` instead. `notice` is a message to
 * show on opening, such as why Google sign-in was refused. "forgot" asks for
 * an email; "reset" is where the emailed link lands, with its `token`.
 */
export function AuthDialog({
  initialMode,
  intercepted = false,
  notice: initialNotice,
  token,
}: {
  initialMode: Mode;
  intercepted?: boolean;
  notice?: string;
  token?: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [notice, setNotice] = useState<Notice | undefined>(initialNotice ? { tone: "danger", text: initialNotice } : undefined);
  const [open, setOpen] = useState(true);
  // Whatever had focus before the pop-up opened (the link that opened it).
  const [opener] = useState(() => (typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null)));
  const firstAction = useRef<HTMLButtonElement>(null);
  const switched = useRef(false);

  useEffect(() => {
    // Google first when it's showing, otherwise the view's first field.
    if (switched.current) (firstAction.current ?? document.querySelector<HTMLInputElement>('[role="dialog"] input'))?.focus();
  }, [mode]);

  function close() {
    setOpen(false);
    window.setTimeout(() => (intercepted ? router.back() : router.push("/")), CLOSE_MS);
  }

  // Switching between the two pop-ups swaps the content in place and
  // rewrites the URL, so Back still closes the pop-up and refresh reopens it.
  function switchTo(next: Mode, withNotice?: Notice) {
    switched.current = true;
    setNotice(withNotice);
    setMode(next);
    // "forgot" stays on /sign-in, so a refresh comes back to signing in.
    if (next === "sign-in" || next === "sign-up") {
      const search = mode === "reset" ? "" : window.location.search;
      window.history.replaceState(null, "", `/${next}${search}`);
    }
  }

  const nextParam = () => new URLSearchParams(window.location.search).get("next") ?? undefined;
  const go = (href: string) => router.replace(href);

  const signIn = mode === "sign-in";
  const withGoogle = mode === "sign-in" || mode === "sign-up";
  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent
        closeLabel={HEAD[mode].close}
        aria-describedby="auth-sub"
        onOpenAutoFocus={(e) => {
          // Focus the box itself; Tab then reaches Google first.
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          if (intercepted && opener && opener !== document.body) opener.focus();
        }}
      >
        <div className="flex flex-col gap-2.5">
          <LogoMark size={32} />
          <DialogTitle>{HEAD[mode].title}</DialogTitle>
          <DialogDescription id="auth-sub">{HEAD[mode].sub}</DialogDescription>
        </div>

        {notice && <NoticeBox notice={notice} />}

        {withGoogle && (
          <>
            <GoogleButton
              ref={firstAction}
              intent={mode as "sign-in" | "sign-up"}
              onRefused={(text) => setNotice({ tone: "danger", text })}
              next={nextParam}
            />
            <div
              role="separator"
              className="flex items-center gap-3.5 text-[13px] text-hint before:h-px before:flex-auto before:bg-edge after:h-px after:flex-auto after:bg-edge"
            >
              {signIn ? "or sign in with email" : "or use your email"}
            </div>
          </>
        )}

        {mode === "sign-in" && <SignInForm onDone={go} next={nextParam} onForgot={() => switchTo("forgot")} />}
        {mode === "sign-up" && <SignUpForm onDone={go} />}
        {mode === "forgot" && <ForgotForm />}
        {mode === "reset" && (
          <ResetForm
            token={token ?? ""}
            onDone={() => switchTo("sign-in", { tone: "success", text: "Password changed. Sign in with your new password." })}
            onExpired={() =>
              switchTo("forgot", { tone: "danger", text: "That reset link has expired or was already used. Send yourself a new one." })
            }
          />
        )}

        <p className="m-0 text-center text-[14px] text-ink-2">
          {mode === "sign-in" ? "New to CoursePath? " : mode === "sign-up" ? "Already have an account? " : "Remembered it? "}
          <a
            href={signIn ? "/sign-up" : "/sign-in"}
            className="font-semibold text-accent no-underline hover-fine:underline hover-fine:underline-offset-3"
            onClick={(e) => {
              e.preventDefault();
              switchTo(signIn ? "sign-up" : "sign-in");
            }}
          >
            {signIn ? "Create an account" : "Sign in"}
          </a>
        </p>
      </DialogContent>
    </Dialog>
  );
}

function NoticeBox({ notice }: { notice: Notice }) {
  const danger = notice.tone === "danger";
  return (
    <p
      role={danger ? "alert" : "status"}
      className={cn(
        "m-0 flex items-start gap-2 rounded-[14px] border-[1.5px] px-[18px] py-4 text-[14px] leading-[1.5]",
        danger ? "border-danger-line bg-danger-fill text-danger-ink" : "border-transparent bg-accent-tint text-accent-ink",
      )}
    >
      {danger ? <AlertIcon size={18} className="mt-0.5 shrink-0" /> : <CheckIcon size={18} className="mt-0.5 shrink-0" />}
      {notice.text}
    </p>
  );
}

/* ----------------------------------------------------------------- Google */

// Google's rules: white fill, 1px #747775 inside stroke, #1F1F1F 14/20 medium
// text, 12px before the logo, 10px between logo and text, pill allowed.
function GoogleButton({
  ref,
  intent,
  onRefused,
  next,
}: {
  ref: React.Ref<HTMLButtonElement>;
  intent: Mode;
  onRefused: (message: string) => void;
  next: () => string | undefined;
}) {
  const [pending, setPending] = useState(false);
  return (
    <button
      ref={ref}
      type="button"
      disabled={pending}
      aria-busy={pending || undefined}
      onClick={async () => {
        setPending(true);
        const result = await googleAction(next());
        // Google's page is on another site, so this is a full navigation.
        if (result.ok) return window.location.assign(result.url);
        setPending(false);
        onRefused(result.message);
      }}
      className="press inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border-0 bg-white px-3 font-google text-[14px] leading-5 font-medium text-[#1F1F1F] shadow-[inset_0_0_0_1px_#747775] [transition:background-color_200ms_ease,transform_160ms_var(--ease)] hover-fine:bg-[#F6F7F7] disabled:cursor-progress"
    >
      <GoogleG size={20} />
      {intent === "sign-in" ? "Continue with Google" : "Sign up with Google"}
    </button>
  );
}

/* ------------------------------------------------------------------ forms */

const MISMATCH = "That email and password don't match. Try again or reset your password.";

function summaryFrom(errors: FieldErrors, ids: Record<string, string>, skipTypes: string[] = []) {
  return Object.entries(errors)
    .filter(([, e]) => e?.message && !skipTypes.includes(String(e.type)))
    .map(([name, e]) => ({ id: ids[name], message: String(e!.message) }));
}

function SignInForm({
  onDone,
  next,
  onForgot,
}: {
  onDone: (href: string) => void;
  next: () => string | undefined;
  onForgot: () => void;
}) {
  const [pending, setPending] = useState(false);
  const ids = { email: "auth-email", password: "auth-pw" };
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { email: "", password: "" },
  });

  const submit = handleSubmit(
    async (values) => {
      setPending(true);
      const result = await signInAction(values, next());
      if (result.ok) return onDone(result.redirectTo);
      setPending(false);
      setError("password", { type: "server", message: MISMATCH }, { shouldFocus: true });
    },
    (errs) => shake(Object.keys(errs).map((k) => ids[k as keyof typeof ids])),
  );

  return (
    <form noValidate aria-label="Sign in with email" onSubmit={submit} className="flex flex-col gap-4">
      <ErrorSummary items={summaryFrom(errors, ids, ["server"])} />
      <TextField
        id={ids.email}
        label="Email"
        type="email"
        autoComplete="email"
        readOnly={pending}
        error={errors.email?.message}
        {...register("email")}
      />
      <TextField
        id={ids.password}
        label="Password"
        type="password"
        autoComplete="current-password"
        readOnly={pending}
        error={errors.password?.message}
        labelAside={
          <button
            type="button"
            onClick={onForgot}
            className="cursor-pointer border-0 bg-transparent p-0 text-[14px] font-semibold text-accent hover-fine:underline hover-fine:underline-offset-3"
          >
            Forgot password?
          </button>
        }
        {...register("password")}
      />
      <SubmitButton pending={pending} label="Sign in" pendingLabel="Signing in" />
    </form>
  );
}

function SignUpForm({ onDone }: { onDone: (href: string) => void }) {
  const [pending, setPending] = useState(false);
  const ids = { name: "auth-name", email: "auth-email", password: "auth-pw" };
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { name: "", email: "", password: "" },
  });

  const submit = handleSubmit(
    async (values) => {
      setPending(true);
      const result = await signUpAction(values);
      if (result.ok) return onDone(result.redirectTo);
      setPending(false);
      if (result.message) setError("email", { type: "server", message: result.message }, { shouldFocus: true });
    },
    (errs) => shake(Object.keys(errs).map((k) => ids[k as keyof typeof ids])),
  );

  return (
    <form noValidate aria-label="Create account with email" onSubmit={submit} className="flex flex-col gap-4">
      <ErrorSummary items={summaryFrom(errors, ids, ["server"])} />
      <TextField id={ids.name} label="Full name" autoComplete="name" readOnly={pending} error={errors.name?.message} {...register("name")} />
      <TextField
        id={ids.email}
        label="USIU email"
        type="email"
        autoComplete="email"
        readOnly={pending}
        error={errors.email?.message}
        {...register("email")}
      />
      <TextField
        id={ids.password}
        label="Password"
        type="password"
        autoComplete="new-password"
        readOnly={pending}
        hint="At least 8 characters."
        error={errors.password?.message}
        {...register("password")}
      />
      <SubmitButton pending={pending} label="Create account" pendingLabel="Creating account" />
    </form>
  );
}

function ForgotForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const ids = { email: "auth-email" };
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { email: "" },
  });

  const submit = handleSubmit(
    async (values) => {
      const result = await forgotPasswordAction(values);
      if (result.ok) setSentTo(values.email.trim().toLowerCase());
    },
    (errs) => shake(Object.keys(errs).map((k) => ids[k as keyof typeof ids])),
  );

  if (sentTo) {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-[14px] bg-accent-tint px-[18px] py-4 text-[14px] leading-[1.5] text-accent-ink">
        <p className="m-0 flex items-center gap-2 font-semibold">
          <CheckIcon size={18} />
          Check your email
        </p>
        <p className="m-0">
          If {sentTo} has a CoursePath account, a link to choose a new password is on its way. It works once, for the next hour.
        </p>
        <p className="m-0 text-ink-2">Nothing after a few minutes? Check your spam folder, or ask your department admin for a temporary password.</p>
      </div>
    );
  }

  return (
    <form noValidate aria-label="Send a password reset link" onSubmit={submit} className="flex flex-col gap-4">
      <ErrorSummary items={summaryFrom(errors, ids)} />
      <TextField
        id={ids.email}
        label="Email"
        type="email"
        autoComplete="email"
        readOnly={isSubmitting}
        error={errors.email?.message}
        {...register("email")}
      />
      <SubmitButton pending={isSubmitting} label="Send reset link" pendingLabel="Sending" />
    </form>
  );
}

function ResetForm({ token, onDone, onExpired }: { token: string; onDone: () => void; onExpired: () => void }) {
  const ids = { password: "auth-pw", confirm: "auth-pw2" };
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { password: "", confirm: "" },
  });

  const submit = handleSubmit(
    async (values) => {
      const result = await resetPasswordAction(values, token);
      if (result.ok) onDone();
      else onExpired();
    },
    (errs) => shake(Object.keys(errs).map((k) => ids[k as keyof typeof ids])),
  );

  return (
    <form noValidate aria-label="Choose a new password" onSubmit={submit} className="flex flex-col gap-4">
      <ErrorSummary items={summaryFrom(errors, ids)} />
      <TextField
        id={ids.password}
        label="New password"
        type="password"
        autoComplete="new-password"
        readOnly={isSubmitting}
        hint="At least 8 characters."
        error={errors.password?.message}
        {...register("password")}
      />
      <TextField
        id={ids.confirm}
        label="Type it again"
        type="password"
        autoComplete="new-password"
        readOnly={isSubmitting}
        error={errors.confirm?.message}
        {...register("confirm")}
      />
      <SubmitButton pending={isSubmitting} label="Save new password" pendingLabel="Saving" />
    </form>
  );
}

function TextField({
  id,
  label,
  error,
  hint,
  labelAside,
  className,
  ...input
}: React.ComponentProps<"input"> & { id: string; label: string; error?: string; hint?: string; labelAside?: ReactNode }) {
  // The error replaces the hint rather than repeating it.
  if (error) hint = undefined;
  const described = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(" ") || undefined;
  return (
    <Field>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        {labelAside}
      </div>
      <input
        id={id}
        className={cn(inputClass, className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={described}
        {...input}
      />
      {hint && (
        <p id={`${id}-hint`} className="m-0 text-[13px] leading-[1.45] text-hint">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-err`}>{error}</FieldError>
    </Field>
  );
}

function SubmitButton({ pending, label, pendingLabel }: { pending: boolean; label: string; pendingLabel: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending || undefined}
      className="press mt-1 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-accent text-[15px] font-semibold text-white [transition:background-color_200ms_ease,transform_160ms_var(--ease)] hover-fine:enabled:bg-ink disabled:cursor-progress"
    >
      {pending ? (
        <>
          {pendingLabel}
          <PendingDots />
        </>
      ) : (
        label
      )}
    </button>
  );
}
