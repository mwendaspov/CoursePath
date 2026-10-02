"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";
import { CloseIcon } from "@/components/app/icons";

// Radix Dialog gives the focus trap, Escape and click-outside to close, and
// aria-modal. The look follows sign-in-modal.html: ink backdrop at 50% with a
// 3px blur, a 24px-radius white box, and the motion in globals.css
// (.cp-overlay / .cp-dialog).

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

function DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn("cp-overlay fixed inset-0 z-50 bg-[rgba(21,23,28,.5)] backdrop-blur-[3px]", className)}
      {...props}
    />
  );
}

function DialogContent({
  className,
  children,
  closeLabel,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  /** Accessible name for the round close button; omit to hide the button. */
  closeLabel?: string;
}) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        aria-modal="true"
        className={cn(
          "cp-dialog fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100%-48px)] w-[440px] [&>*]:shrink-0 max-w-[calc(100%-32px)] origin-center flex-col gap-5 overflow-auto rounded-[24px] bg-white p-8 text-ink shadow-[0_1px_0_rgba(21,23,28,.04),0_32px_80px_-24px_rgba(21,23,28,.45)] outline-none narrow:p-6",
          className,
        )}
        {...props}
      >
        {children}
        {closeLabel && (
          <DialogPrimitive.Close
            aria-label={closeLabel}
            className="press-icon absolute top-4 right-4 grid size-9 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-ink-2 [transition:background-color_200ms_ease,color_200ms_ease,transform_160ms_var(--ease)] hover-fine:bg-hairline hover-fine:text-ink"
          >
            <CloseIcon size={18} />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("display m-0 text-[28px] leading-[1.1] font-bold tracking-[-0.02em]", className)}
      {...props}
    />
  );
}

function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("m-0 text-[15px] leading-[1.5] text-ink-2", className)}
      {...props}
    />
  );
}

export { Dialog, DialogClose, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger };
