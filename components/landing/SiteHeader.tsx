"use client";

import Link from "next/link";
import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { LogoMark } from "./icons";

export function SiteHeader() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          root.current,
          { boxShadow: "0 1px 0 rgba(21,23,28,0)" },
          {
            boxShadow: "0 1px 0 rgba(21,23,28,0.12)",
            ease: "none",
            scrollTrigger: { start: 0, end: 160, scrub: true },
          },
        );
      });
    },
    { scope: root },
  );

  return (
    <header ref={root} className="sticky top-0 z-10 bg-bg">
      <div className="wrap grid h-[76px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-6 narrow:grid-cols-[minmax(0,1fr)_auto]">
        <nav aria-label="Primary" className="flex items-center gap-7 justify-self-start narrow:hidden">
          <a className="nav-link" href="#how">
            How it works
          </a>
          <a className="nav-link" href="#features">
            Features
          </a>
        </nav>
        <a
          href="#top"
          aria-label="CoursePath home"
          className="flex items-center gap-2.5 justify-self-center text-ink no-underline narrow:justify-self-start"
        >
          <LogoMark />
          <span className="display text-[22px] font-bold tracking-[-0.02em]">CoursePath</span>
        </a>
        <div className="flex items-center gap-5 justify-self-end">
          <Link className="nav-link narrow:hidden" href="/sign-in">
            Sign in
          </Link>
          <Link className="btn btn-primary h-11 px-5 text-[15px]" href="/sign-up">
            Map my degree
          </Link>
        </div>
      </div>
    </header>
  );
}
