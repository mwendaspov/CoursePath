import { cn } from "@/lib/utils";

// Recoloured to #E9EBEE; the `.sk` class in globals.css adds the
// translateX shimmer (off under reduced motion).
function Skeleton({
  className,
  shape = "block",
  ...props
}: React.ComponentProps<"span"> & { shape?: "block" | "pill" | "circle" }) {
  return (
    <span
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("sk", shape === "pill" && "rounded-full", shape === "circle" && "rounded-full", className)}
      {...props}
    />
  );
}

export { Skeleton };
