"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/app/actions";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { Module, SessionUser } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChevronDownIcon, LogoMark } from "./icons";
import { SearchCommand } from "./SearchCommand";

export type NavItem = { href: string; label: string; short: string };

export const STUDENT_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", short: "Dashboard" },
  { href: "/map", label: "Prerequisite map", short: "Map" },
  { href: "/register", label: "Register", short: "Register" },
  { href: "/report", label: "Credit report", short: "Report" },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin/modules", label: "Modules", short: "Modules" },
  { href: "/admin/terms", label: "Terms", short: "Terms" },
  { href: "/admin/sections", label: "Sections", short: "Sections" },
  { href: "/admin/prerequisites", label: "Prerequisites", short: "Prereqs" },
  { href: "/admin/students", label: "Students", short: "Students" },
  { href: "/admin/reports", label: "Reports", short: "Reports" },
];

/**
 * App shell: 72px, page-coloured, hairline below. Logo left, nav pills in a
 * white group in the centre, search and account on the right. Below 860px
 * the pills drop to a second row with short labels.
 */
export function AppHeader({
  variant,
  user,
  searchIndex,
}: {
  variant: "student" | "admin";
  user: Pick<SessionUser, "name" | "email">;
  searchIndex: Promise<Pick<Module, "code" | "title">[]>;
}) {
  const pathname = usePathname();
  const nav = variant === "admin" ? ADMIN_NAV : STUDENT_NAV;
  const home = nav[0].href;
  const initials = user.name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const [first, last] = user.name.split(/\s+/);

  return (
    <header className="border-b border-edge bg-bg print:hidden">
      {/* Sides size to their content so the account menu never slides under the pills. */}
      <div className="mx-auto grid h-[72px] max-w-[1360px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-6 px-10 narrow:h-auto narrow:grid-cols-[minmax(0,1fr)_auto] narrow:gap-x-3 narrow:gap-y-3 narrow:px-4 narrow:py-3">
        <Link
          href={home}
          aria-label="CoursePath home"
          className="flex items-center gap-2.5 justify-self-start text-ink no-underline hover:text-ink"
        >
          <LogoMark />
          <span className="display text-[20px] font-bold tracking-[-0.02em]">CoursePath</span>
        </Link>

        <nav
          aria-label="Main"
          className="flex gap-0.5 justify-self-center rounded-full border border-edge bg-white p-1 narrow:order-last narrow:col-span-2 narrow:justify-self-stretch narrow:overflow-x-auto narrow:[scrollbar-width:none]"
        >
          {nav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-[38px] items-center justify-center rounded-full text-[14px] font-semibold whitespace-nowrap no-underline narrow:flex-1 narrow:px-2",
                  // Six admin pills need a little less room each than the student four.
                  variant === "admin" ? "px-3" : "px-4",
                  active ? "bg-ink text-white hover:text-white" : "text-ink-2 hover:text-ink hover-fine:bg-hairline",
                )}
              >
                <span className="narrow:hidden">{item.label}</span>
                <span className="hidden narrow:inline">{item.short}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3.5 justify-self-end narrow:gap-2">
          <SearchCommand variant={variant} nav={nav} index={searchIndex} />
          {variant === "admin" && (
            <Badge variant="locked" className="narrow:hidden">
              Department admin
            </Badge>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={`Account menu for ${user.name}`}
              className="flex h-11 cursor-pointer items-center gap-2.5 rounded-full border border-edge bg-white py-0 pr-3 pl-1 text-[14px] font-semibold whitespace-nowrap text-ink [transition:border-color_200ms_ease] hover-fine:border-field narrow:pr-1"
            >
              <span className="grid size-[34px] place-items-center rounded-full bg-ink text-[13px] text-white">{initials}</span>
              <span className="narrow:hidden">
                {first} {last ? `${last[0]}.` : ""}
              </span>
              <ChevronDownIcon size={16} className="narrow:hidden" />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>
                <span className="font-semibold">{user.name}</span>
                <span className="text-[13px] font-normal text-hint">{user.email}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => signOutAction()}>Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
