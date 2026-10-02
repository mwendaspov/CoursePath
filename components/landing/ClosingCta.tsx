"use client";

import Link from "next/link";
import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { ArrowRight } from "./icons";

export function ClosingCta() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        // Timeline spans the full crossing (0 → 1); the line draws from 5% to 55%.
        gsap
          .timeline({
            scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true },
          })
          .fromTo(
            "[data-route]",
            { strokeDasharray: 1, strokeDashoffset: 1 },
            { strokeDashoffset: 0, duration: 0.5, ease: "none" },
            0.05,
          )
          .set({}, {}, 1);
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="start" className="relative overflow-hidden pt-[140px] pb-[160px]">
      <svg
        viewBox="0 0 1440 520"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          data-route
          pathLength={1}
          d="M-20 440 H360 L520 280 H980 L1140 120 H1460"
          fill="none"
          stroke="var(--accent)"
          strokeOpacity="0.16"
          strokeWidth="18"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="wrap relative flex flex-col items-start gap-7">
        <h2 className="display max-w-[13ch] text-[84px] leading-[0.98] font-bold tracking-[-0.04em] narrow:text-[44px]">
          Graduate on the route you planned.
        </h2>
        <p className="max-w-[50ch] text-[19px] leading-[1.55] text-ink-2">
          Built at USIU-Africa as a contribution to SDG 4, Quality Education, so fewer students lose a semester to a
          rule they never saw.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link className="btn btn-primary" href="/sign-up">
            Map my degree <ArrowRight />
          </Link>
          <Link id="signin" className="btn btn-ghost" href="/sign-in">
            Sign in
          </Link>
        </div>
      </div>
    </section>
  );
}
