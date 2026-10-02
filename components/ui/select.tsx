"use client";

import * as React from "react";
import { Select as SelectPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";
import { CheckIcon, ChevronDownIcon } from "@/components/app/icons";

// Styled as the 46px input from the reference pages, chevron on the right.
// Invalid state comes from aria-invalid on the trigger.

const Select = SelectPrimitive.Root;
const SelectGroup = SelectPrimitive.Group;
const SelectValue = SelectPrimitive.Value;

function SelectTrigger({
  className,
  children,
  size = "md",
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & { size?: "md" | "sm" }) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      className={cn(
        "flex w-full cursor-pointer items-center justify-between gap-2 rounded-[12px] border-[1.5px] border-field bg-white pr-3.5 pl-3.5 text-left text-[15px] text-ink",
        "[transition:border-color_160ms_ease,box-shadow_160ms_ease] focus-visible:border-accent focus-visible:shadow-[0_0_0_3px_rgba(36,64,214,.18)] focus-visible:outline-none",
        "data-placeholder:text-ink-3 disabled:cursor-not-allowed disabled:bg-muted-fill",
        "aria-invalid:border-danger aria-invalid:bg-danger-fill aria-invalid:focus-visible:shadow-[0_0_0_3px_rgba(194,54,28,.18)]",
        "[&>span]:truncate",
        size === "md" ? "h-[46px]" : "h-[42px]",
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon size={18} className="shrink-0 text-ink-2" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

function SelectContent({
  className,
  children,
  position = "popper",
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        position={position}
        sideOffset={sideOffset}
        className={cn(
          "relative z-50 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-[14px] border border-edge bg-white p-1.5 text-ink shadow-[0_16px_40px_-16px_rgba(21,23,28,.35)]",
          "duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          className,
        )}
        {...props}
      >
        <SelectPrimitive.Viewport>{children}</SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

function SelectItem({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "relative flex min-h-10 w-full cursor-pointer items-center rounded-[10px] py-2 pr-9 pl-3 text-[15px] outline-none select-none",
        "focus:bg-hairline data-[state=checked]:font-semibold data-disabled:pointer-events-none data-disabled:text-hint",
        className,
      )}
      {...props}
    >
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <span className="absolute right-3 flex text-accent">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon size={16} />
        </SelectPrimitive.ItemIndicator>
      </span>
    </SelectPrimitive.Item>
  );
}

export { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue };
