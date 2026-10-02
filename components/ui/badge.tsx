import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// Status tags: done, enrolled (in progress), ready, locked.
const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full font-semibold whitespace-nowrap [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        done: "bg-ink text-white",
        enrolled: "bg-white text-ink shadow-[inset_0_0_0_1.5px_var(--ink)]",
        ready: "bg-accent-tint text-accent-ink",
        locked: "bg-hairline text-ink-2",
      },
      size: {
        md: "h-[26px] px-2.5 text-[12px]",
        sm: "h-[22px] px-2.5 text-[11px]",
      },
    },
    defaultVariants: { variant: "locked", size: "md" },
  },
);

function Badge({
  className,
  variant,
  size,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant, size }), className)} {...props} />;
}

export { Badge, badgeVariants };
