"use client";

import Link from "next/link";
import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { ArrowRight } from "./icons";

// data-hero marks what the load timeline animates; data-d is the start offset in ms.
// Offsets and durations are lifted from the reference's CSS keyframes.
export function Hero() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(root);
        const at = (el: Element) => Number(el.getAttribute("data-d") ?? 0) / 1000;
        const tl = gsap.timeline({ defaults: { ease: "cp-ease" } });

        q('[data-hero="rise"]').forEach((el) => {
          tl.fromTo(
            el,
            { opacity: 0, y: 16, filter: "blur(6px)" },
            { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.8, clearProps: "filter" },
            at(el),
          );
        });
        q('[data-hero="draw"]').forEach((el) => {
          tl.fromTo(el, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: "cp-ease-io" }, at(el));
        });
        q('[data-hero="stop"]').forEach((el) => {
          tl.fromTo(
            el,
            { opacity: 0, scale: 0.9, transformOrigin: "50% 50%" },
            { opacity: 1, scale: 1, duration: 0.42 },
            at(el),
          );
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="top" className="wrap flex min-h-[min(100vh,860px)] items-center pt-[72px] pb-24">
      <div className="grid w-full grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-center gap-16 narrow:grid-cols-[minmax(0,1fr)] narrow:gap-10">
        <div className="flex flex-col gap-7">
          <h1
            data-hero="rise"
            className="display text-[76px] leading-[0.98] font-bold tracking-[-0.035em] narrow:text-[48px]"
          >
            Every prerequisite, on one map.
          </h1>
          <p data-hero="rise" data-d="90" className="max-w-[44ch] text-[20px] leading-[1.55] text-ink-2">
            CoursePath draws your prerequisite chains as a route, so you register for the right modules the first
            time.
          </p>
          <div data-hero="rise" data-d="180" className="flex flex-wrap gap-3">
            <Link className="btn btn-primary" href="/sign-up">
              Map my degree <ArrowRight />
            </Link>
            <a className="btn btn-ghost" href="#how">
              See how it works
            </a>
          </div>
        </div>

        <figure className="flex flex-col gap-4">
          <div
            data-hero="rise"
            data-d="120"
            className="panel rounded-[28px] border border-[#E2E4E8] p-5 shadow-[0_1px_0_rgba(21,23,28,.06),0_24px_60px_-28px_rgba(21,23,28,.28)]"
          >
            <HeroMap />
          </div>
          <figcaption data-hero="rise" data-d="300" className="flex flex-wrap items-center gap-[22px] text-[14px] text-ink-2">
            <span className="inline-flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <circle cx="7" cy="7" r="6" fill="#15171C" />
              </svg>
              Completed
            </span>
            <span className="inline-flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <circle cx="7" cy="7" r="5" fill="#FFFFFF" stroke="var(--accent)" strokeWidth="3" />
              </svg>
              Ready to take
            </span>
            <span className="inline-flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <circle cx="7" cy="7" r="5" fill="#FFFFFF" stroke="#A9AEB6" strokeWidth="2.5" />
              </svg>
              Locked
            </span>
            <span className="ml-auto text-ink-3">Sample route. Module codes are illustrative.</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

function HeroMap() {
  return (
    <svg
      viewBox="0 0 660 460"
      width="100%"
      role="img"
      aria-label="Sample prerequisite map. SWE1010, SWE2020, MTH1109 and MTH2210 are completed. SWE3030 is ready to take. SWE4040, SWE4900 and SWE3050 are locked."
      className="block overflow-visible"
    >
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="12">
        <path data-hero="draw" data-d="200" pathLength={1} d="M60 380 H220 L300 300 H380 L460 220 H540 V100" stroke="#D3D6DB" />
        <path data-hero="draw" data-d="260" pathLength={1} d="M60 180 H240 L360 300 H380" stroke="#D3D6DB" />
        <path data-hero="draw" data-d="320" pathLength={1} d="M380 300 L460 380 H580" stroke="#D3D6DB" />
        <path data-hero="draw" data-d="420" pathLength={1} d="M60 380 H220" stroke="#15171C" />
        <path data-hero="draw" data-d="440" pathLength={1} d="M60 180 H170" stroke="#15171C" />
        <path data-hero="draw" data-d="620" pathLength={1} d="M220 380 L300 300 H380" stroke="var(--accent)" />
        <path data-hero="draw" data-d="640" pathLength={1} d="M170 180 H240 L360 300 H380" stroke="var(--accent)" />
      </g>
      <g>
        <circle data-hero="stop" data-d="500" cx="60" cy="380" r="11" fill="#15171C" />
        <circle data-hero="stop" data-d="540" cx="220" cy="380" r="11" fill="#15171C" />
        <circle data-hero="stop" data-d="500" cx="60" cy="180" r="11" fill="#15171C" />
        <circle data-hero="stop" data-d="540" cx="170" cy="180" r="11" fill="#15171C" />
        {/* fill-opacity, not opacity: the pop tween animates opacity to 1. */}
        <circle data-hero="stop" data-d="900" cx="380" cy="300" r="28" fill="var(--accent)" fillOpacity="0.14" />
        <circle data-hero="stop" data-d="860" cx="380" cy="300" r="15" fill="#FFFFFF" stroke="var(--accent)" strokeWidth="5" />
        <circle data-hero="stop" data-d="700" cx="540" cy="220" r="10" fill="#FFFFFF" stroke="#A9AEB6" strokeWidth="4" />
        <circle data-hero="stop" data-d="740" cx="540" cy="100" r="10" fill="#FFFFFF" stroke="#A9AEB6" strokeWidth="4" />
        <circle data-hero="stop" data-d="720" cx="580" cy="380" r="10" fill="#FFFFFF" stroke="#A9AEB6" strokeWidth="4" />
      </g>
      <g data-hero="rise" data-d="760" className="mono" fontSize="14" fontWeight="600" fill="#15171C">
        <text x="60" y="420" textAnchor="middle">SWE1010</text>
        <text x="220" y="420" textAnchor="middle">SWE2020</text>
        <text x="60" y="152" textAnchor="middle">MTH1109</text>
        <text x="170" y="152" textAnchor="middle">MTH2210</text>
        <text x="408" y="296" fill="var(--accent)" fontSize="16">SWE3030</text>
        <text
          x="408"
          y="318"
          fill="var(--accent)"
          fontWeight="500"
          fontSize="13"
          style={{ fontFamily: "var(--font-body), sans-serif" }}
        >
          Ready to take
        </text>
        <text x="560" y="226" fill="#6B707A">SWE4040</text>
        <text x="560" y="106" fill="#6B707A">SWE4900</text>
        <text x="580" y="420" textAnchor="middle" fill="#6B707A">SWE3050</text>
      </g>
    </svg>
  );
}
