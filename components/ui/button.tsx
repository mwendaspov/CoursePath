import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

// Pill buttons from APP_HANDOFF.md section 1. Press scales to .97 (.94 for
// icon buttons) over 160ms; hover colours only apply to a fine pointer.
const buttonVariants = cva(
  [
    "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border-0 font-semibold whitespace-nowrap no-underline select-none",
    "[transition:transform_160ms_var(--ease),background-color_200ms_ease,color_200ms_ease,box-shadow_200ms_ease]",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
    "aria-busy:cursor-progress",
    "disabled:cursor-not-allowed disabled:bg-track disabled:text-hint disabled:shadow-none",
    "aria-disabled:cursor-not-allowed aria-disabled:bg-track aria-disabled:text-hint aria-disabled:shadow-none",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-accent text-white hover-fine:enabled:not-aria-disabled:bg-ink [a]:hover-fine:bg-ink",
        ghost:
          "bg-transparent text-ink shadow-[inset_0_0_0_1.5px_var(--field)] hover-fine:enabled:not-aria-disabled:shadow-[inset_0_0_0_1.5px_var(--ink)] [a]:hover-fine:shadow-[inset_0_0_0_1.5px_var(--ink)]",
        icon: "bg-transparent text-ink-2 hover-fine:bg-hairline hover-fine:text-ink",
      },
      size: {
        md: "h-11 px-5 text-[15px]",
        sm: "h-9 gap-1.5 px-3.5 text-[14px]",
        lg: "h-[50px] px-6 text-[16px]",
        icon: "size-9 p-0",
        "icon-sm": "size-6 p-0",
      },
    },
    compoundVariants: [
      { variant: ["primary", "ghost"], className: "active:not-disabled:not-aria-disabled:scale-[.97]" },
      { variant: "icon", className: "active:scale-[.94]" },
    ],
    defaultVariants: { variant: "primary", size: "md" },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  type,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      type={asChild ? undefined : (type ?? "button")}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
