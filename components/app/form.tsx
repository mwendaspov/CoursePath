"use client";

import { cn } from "@/lib/utils";
import { AlertIcon } from "./icons";

const COUNT = ["", "One", "Two", "Three", "Four", "Five"];

/** Red summary at the top of a form; each problem links to (and focuses) its field. */
export function ErrorSummary({ items, className }: { items: { id: string; message: string }[]; className?: string }) {
  if (!items.length) return null;
  const n = items.length;
  return (
    <div
      role="alert"
      aria-labelledby="error-summary-title"
      className={cn("flex flex-col gap-2.5 rounded-[14px] border-[1.5px] border-danger-line bg-danger-fill px-[18px] py-4", className)}
    >
      <p id="error-summary-title" className="m-0 flex items-center gap-2 text-[15px] font-semibold text-danger-ink">
        <AlertIcon size={18} />
        {n === 1 ? "One field needs attention" : `${COUNT[n] ?? n} fields need attention`}
      </p>
      <ul className="m-0 flex flex-col gap-1 pl-[26px] text-[14px]">
        {items.map((item) => (
          <li key={item.id + item.message}>
            <a
              href={`#${item.id}`}
              className="text-danger-ink underline-offset-3 hover:text-danger-ink"
              onClick={(e) => {
                const el = document.getElementById(item.id);
                if (!el) return;
                e.preventDefault();
                el.focus();
                el.scrollIntoView({ block: "center", behavior: "smooth" });
              }}
            >
              {item.message.split(/\.\s/)[0].replace(/\.$/, "")}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Shake each invalid field once (360ms, ±5px, settling). Skipped under reduced motion. */
export function shake(ids: string[]) {
  if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const id of ids) {
    document.getElementById(id)?.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-5px)", offset: 0.2 },
        { transform: "translateX(4px)", offset: 0.45 },
        { transform: "translateX(-2px)", offset: 0.7 },
        { transform: "translateX(1px)", offset: 0.9 },
        { transform: "translateX(0)" },
      ],
      { duration: 360, easing: "cubic-bezier(.23,1,.32,1)" },
    );
  }
}
