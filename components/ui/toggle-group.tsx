"use client";

import * as React from "react";
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

// Segmented control: a single-choice ToggleGroup in a white pill with an ink
// indicator that slides between equal-width items (240ms --ease-io; it jumps
// under reduced motion via `.seg-ind` in globals.css).
function ToggleGroup<T extends string>({
  className,
  options,
  value,
  onValueChange,
  itemWidth,
  ...props
}: Omit<React.ComponentProps<typeof ToggleGroupPrimitive.Root>, "type" | "value" | "defaultValue" | "onValueChange"> & {
  options: readonly { value: T; label: string; short?: string }[];
  value: T;
  onValueChange: (value: T) => void;
  /** Width of each item in px at desktop sizes. Items share the width evenly when narrow. */
  itemWidth: number;
}) {
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  return (
    <ToggleGroupPrimitive.Root
      data-slot="toggle-group"
      type="single"
      role="radiogroup"
      value={value}
      onValueChange={(v) => v && onValueChange(v as T)}
      style={{ "--w": `${itemWidth}px`, "--n": options.length } as React.CSSProperties}
      className={cn(
        "relative inline-flex w-[calc(var(--w)*var(--n)+10px)] max-w-full rounded-full border border-edge bg-white p-1",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className="seg-ind absolute top-1 bottom-1 left-1 w-[calc((100%-10px)/var(--n))] rounded-full bg-ink [transition:transform_240ms_var(--ease-io)]"
        style={{ transform: `translateX(${index * 100}%)` }}
      />
      {options.map((o) => (
        <ToggleGroupPrimitive.Item
          key={o.value}
          value={o.value}
          aria-label={o.short ? o.label : undefined}
          data-slot="toggle-group-item"
          className={cn(
            "relative z-[1] h-9 min-w-0 flex-1 cursor-pointer truncate rounded-full border-0 bg-transparent px-2 text-[14px] font-semibold text-ink-2 [transition:color_200ms_ease]",
            "data-[state=on]:text-white not-data-[state=on]:hover-fine:text-ink",
          )}
        >
          {o.short ? (
            <>
              <span className="narrow:hidden">{o.label}</span>
              <span aria-hidden="true" className="hidden narrow:inline">
                {o.short}
              </span>
            </>
          ) : (
            o.label
          )}
        </ToggleGroupPrimitive.Item>
      ))}
    </ToggleGroupPrimitive.Root>
  );
}

export { ToggleGroup };
