import type { ComponentProps, ReactNode } from "react";
import { cn, formatCode } from "@/lib/utils";
import { AlertIcon } from "./icons";

/** White card, 1px #E2E4E8 border, 20px radius. */
export function Card({
  className,
  as: Tag = "section",
  ...props
}: Omit<ComponentProps<"section">, "ref"> & { as?: "section" | "aside" | "div" }) {
  return <Tag className={cn("min-w-0 rounded-[20px] border border-edge bg-card", className)} {...props} />;
}

export function CardTitle({ className, ...props }: ComponentProps<"h2">) {
  return <h2 className={cn("m-0 text-[16px] leading-[1.3] font-semibold", className)} {...props} />;
}

/** Page title (h1) with its one-line status, and optional actions on the right. */
export function PageHeader({ title, sub, actions }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex min-h-[70px] items-end justify-between gap-6 narrow:min-h-0 narrow:flex-col narrow:items-start narrow:gap-4">
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className="h1 narrow:text-[30px]">{title}</h1>
        {sub && <div className="m-0 text-[16px] leading-[1.5] text-ink-2">{sub}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

/** Module code in JetBrains Mono, shown as the advising form writes it (SWE 3030). */
export function Code({ className, children, ...props }: ComponentProps<"span">) {
  return (
    <span className={cn("mono text-[14px] font-semibold", className)} {...props}>
      {typeof children === "string" ? formatCode(children) : children}
    </span>
  );
}

export function Hint({ className, ...props }: ComponentProps<"span">) {
  return <span className={cn("text-[13px] leading-[1.45] text-hint", className)} {...props} />;
}

/** Visually hidden live region; loading states announce through it. */
export function Status({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="sr-only">
      {children}
    </p>
  );
}

/* ----------------------------------------------------------------- forms */

export const inputClass = cn(
  "h-[46px] w-full rounded-[12px] border-[1.5px] border-field bg-white px-3.5 text-[15px] text-ink caret-accent",
  "[transition:border-color_160ms_ease,box-shadow_160ms_ease] placeholder:text-ink-3",
  "focus:border-accent focus:shadow-[0_0_0_3px_rgba(36,64,214,.18)] focus-visible:outline-none",
  "read-only:bg-muted-fill read-only:text-ink-2",
  "aria-invalid:border-danger aria-invalid:bg-danger-fill aria-invalid:focus:shadow-[0_0_0_3px_rgba(194,54,28,.18)]",
);

export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("text-[14px] font-semibold text-ink", className)} {...props} />;
}

export function Field({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-2", className)} {...props} />;
}

/** Inline error under a field: #A82E17 with an alert icon. */
export function FieldError({ id, children, className }: { id: string; children?: ReactNode; className?: string }) {
  if (!children) return null;
  return (
    <p id={id} className={cn("m-0 flex items-start gap-1.5 text-[13px] leading-[1.45] text-danger-ink", className)}>
      <AlertIcon size={16} className="mt-px shrink-0" />
      <span>{children}</span>
    </p>
  );
}

/** Three pulsing dots for pending buttons. */
export function PendingDots() {
  return (
    <span className="dot3" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}
