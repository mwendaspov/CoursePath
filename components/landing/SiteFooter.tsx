"use client";

import Link from "next/link";
import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { LogoMark } from "./icons";
import { PHOTO_CREDITS } from "./photos";

function Wordmark({ fill }: { fill: string }) {
  return (
    <svg viewBox="0 0 1000 176" width="100%" aria-hidden="true" className="block">
      <text
        x="0"
        y="148"
        textLength="1000"
        lengthAdjust="spacingAndGlyphs"
        fontWeight="700"
        fontSize="190"
        fill={fill}
        style={{ fontFamily: "var(--font-display), sans-serif" }}
      >
        CoursePath
      </text>
    </svg>
  );
}

const row = "grid grid-cols-3 px-14 narrow:grid-cols-[minmax(0,1fr)] narrow:px-5";

export function SiteFooter() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        // Rise runs from 10% to 90% of the wordmark entering the viewport.
        gsap
          .timeline({
            scrollTrigger: { trigger: "[data-mark-frame]", start: "top bottom", end: "bottom bottom", scrub: true },
          })
          .fromTo(
            "[data-mark-rise]",
            { clipPath: "inset(0% 0% 100% 0%)", yPercent: 40 },
            { clipPath: "inset(0% 0% 0% 0%)", yPercent: 0, duration: 0.8, ease: "none" },
            0.1,
          )
          .set({}, {}, 1);
      });
    },
    { scope: root },
  );

  return (
    <footer ref={root} className="foot flex min-h-[min(100vh,880px)] flex-col bg-accent pt-28 pb-10 text-white">
      <div data-mark-frame className="px-10 narrow:px-5">
        <div data-mark-rise>
          <div className="mark relative w-full" role="img" aria-label="CoursePath">
            <Wordmark fill="#FFFFFF" />
            <div className="mark-wipe absolute inset-0" aria-hidden="true">
              <Wordmark fill="#15171C" />
            </div>
          </div>
        </div>
      </div>

      <div className="min-h-[72px] grow" />

      <div className={`${row} gap-8 text-[17px] leading-[1.4]`}>
        <div className="flex flex-col items-start gap-2.5">
          <a className="foot-link" href="https://github.com/mwendaspov/CoursePath">
            Source code
          </a>
          <a className="foot-link" href="mailto:mwendamanyuira@icloud.com">
            Contact us
          </a>
        </div>
        <p className="text-center text-[#E8ECFF] narrow:text-left">USIU-Africa, Nairobi</p>
        <div className="flex flex-col items-end gap-2.5 narrow:items-start narrow:justify-self-start">
          <a className="foot-link" href="#how">
            How it works
          </a>
          <a className="foot-link" href="#features">
            Features
          </a>
          <Link className="foot-link" href="/sign-in">
            Sign in
          </Link>
        </div>
      </div>

      <div className="min-h-[72px] grow" />

      <div className={`${row} items-center gap-4 text-[14px] text-[#D3D9FA]`}>
        <div className="flex items-center gap-2.5">
          <LogoMark inverse size={22} />
          <span>© 2026 CoursePath. All rights reserved.</span>
        </div>
        <p className="text-center narrow:text-left">For every student who planned to finish on time.</p>
        <Link className="foot-link justify-self-end text-[#D3D9FA] narrow:justify-self-start" href="/sign-up">
          Map my degree
        </Link>
      </div>
      <p className="px-14 pt-6 text-[13px] text-[#D3D9FA] narrow:px-5">
        Photos by {PHOTO_CREDITS.join(", ")} on{" "}
        <a className="foot-link text-[#D3D9FA]" href="https://unsplash.com/">
          Unsplash
        </a>
        .
      </p>
    </footer>
  );
}
