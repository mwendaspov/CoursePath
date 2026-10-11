"use client";

import { useRouter } from "next/navigation";
import { Suspense, use, useEffect, useState } from "react";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import type { Module } from "@/lib/types";
import { formatCode } from "@/lib/utils";
import type { NavItem } from "./AppHeader";
import { PageIcon, SearchIcon } from "./icons";

/** Ctrl K (or ⌘K): search modules and pages. */
export function SearchCommand({
  variant,
  nav,
  index,
}: {
  variant: "student" | "admin";
  nav: NavItem[];
  index: Promise<Pick<Module, "code" | "title">[]>;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search modules and pages"
        aria-keyshortcuts="Control+K"
        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-edge bg-white py-0 pr-1.5 pl-3 text-[14px] font-medium text-hint [transition:border-color_200ms_ease,color_200ms_ease] hover-fine:border-field hover-fine:text-ink narrow:w-10 narrow:justify-center narrow:p-0"
      >
        <SearchIcon size={16} />
        {/* The admin header carries an extra tag, so its search button drops the word. */}
        <span className={variant === "admin" ? "sr-only" : "narrow:hidden"}>Search</span>
        <span aria-hidden="true" className="mono rounded-full bg-chip px-2 py-1 text-[11px] font-semibold whitespace-nowrap text-ink-2 narrow:hidden">
          Ctrl K
        </span>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen} title="Search CoursePath" description="Search modules and pages">
        <CommandInput placeholder="Search modules and pages" />
        <CommandList>
          <CommandEmpty>Nothing matches that. Try a module code like SWE3030.</CommandEmpty>
          <CommandGroup heading="Pages">
            {nav.map((item) => (
              <CommandItem key={item.href} value={item.label} onSelect={() => go(item.href)}>
                <PageIcon size={16} className="text-hint" />
                {item.label}
              </CommandItem>
            ))}
          </CommandGroup>
          <Suspense fallback={null}>
            <ModuleResults index={index} onPick={(code) => go(variant === "admin" ? `/admin/modules?edit=${code}` : `/map?module=${code}`)} />
          </Suspense>
        </CommandList>
      </CommandDialog>
    </>
  );
}

function ModuleResults({ index, onPick }: { index: Promise<Pick<Module, "code" | "title">[]>; onPick: (code: string) => void }) {
  const modules = use(index);
  return (
    <CommandGroup heading="Modules">
      {modules.map((m) => (
        <CommandItem key={m.code} value={`${m.code} ${formatCode(m.code)} ${m.title}`} onSelect={() => onPick(m.code)}>
          <span className="mono w-[76px] shrink-0 text-[13px] font-semibold">{formatCode(m.code)}</span>
          <span className="truncate">{m.title}</span>
        </CommandItem>
      ))}
    </CommandGroup>
  );
}
