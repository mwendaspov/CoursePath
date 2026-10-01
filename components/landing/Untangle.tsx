"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/gsap";

// Final positions and scattered start offsets (--fx / --fy in the reference).
const NODES = [
  { code: "SWE1010", x: 120, y: 280, fx: 580, fy: -160 },
  { code: "MTH1109", x: 120, y: 420, fx: 700, fy: -40 },
  { code: "SWE1020", x: 120, y: 140, fx: 310, fy: 330 },
  { code: "SWE2020", x: 340, y: 280, fx: -160, fy: -190 },
  { code: "MTH2210", x: 340, y: 420, fx: 260, fy: 20 },
  { code: "SWE2030", x: 340, y: 140, fx: 540, fy: 90 },
  { code: "SWE3030", x: 560, y: 280, fx: -260, fy: 50 },
  { code: "SWE3050", x: 560, y: 140, fx: -430, fy: 320 },
  { code: "SWE4040", x: 780, y: 280, fx: -300, fy: -90 },
  { code: "SWE4900", x: 780, y: 140, fx: -530, fy: 70, labelY: -28 },
];

const TANGLE = [
  "M700 120 C560 360 300 -60 180 90",
  "M700 120 C820 20 960 160 880 230",
  "M430 470 C700 560 760 120 880 230",
  "M820 380 C760 520 640 300 600 440",
  "M180 90 C40 260 420 200 300 330",
  "M600 440 C460 520 360 180 300 330",
  "M880 230 C600 300 360 560 130 460",
  "M300 330 C480 400 380 80 480 190",
  "M130 460 C20 300 360 330 250 210",
  "M480 190 C400 300 300 60 250 210",
];

const CLEAN = [
  { wave: 1, d: "M120 280 H340" },
  { wave: 1, d: "M120 280 H200 L340 140" },
  { wave: 1, d: "M120 140 H340" },
  { wave: 1, d: "M120 420 H340" },
  { wave: 2, d: "M340 280 H560" },
  { wave: 2, d: "M340 420 H420 L560 280" },
  { wave: 2, d: "M340 140 H560" },
  { wave: 3, d: "M560 280 H780" },
  { wave: 3, d: "M560 140 H780" },
  { wave: 3, d: "M780 280 V140" },
];

const CAPTIONS = [
  "This is what the catalogue gives you today: prerequisite rules, one pair at a time, with no sense of order.",
  "CoursePath reads every pair and follows each module back through its full chain, however deep it goes.",
  "Then it sorts the chains into levels you can actually take, highlights the longest path to graduation, and flags any loop before a student meets it.",
];

export function Untangle() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(root);
        const hidden = { strokeDashoffset: 1 };
        const drawn = (duration: number) => ({ strokeDashoffset: 0, duration });

        gsap.set([...q("[data-wave]"), ...q("[data-crit]")], { strokeDasharray: 1 });

        // Timeline runs 0 → 1 over the pinned scroll, so positions read as the
        // percentages in the handoff's motion spec.
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root.current,
            pin: true,
            start: "top top",
            end: "+=2000",
            scrub: 1,
            anticipatePin: 1,
          },
        });

        tl.addLabel("tangleOut", 0.24)
          .fromTo(
            q("[data-tangle]"),
            { opacity: 1, filter: "blur(0px)" },
            { opacity: 0, filter: "blur(6px)", duration: 0.22 },
            "tangleOut",
          )
          .addLabel("nodesSettle", 0.26)
          .fromTo(
            q("[data-node]"),
            { x: (i) => NODES[i].fx, y: (i) => NODES[i].fy },
            { x: 0, y: 0, duration: 0.34 },
            "nodesSettle",
          )
          .addLabel("wave1", 0.5)
          .fromTo(q('[data-wave="1"]'), { ...hidden }, drawn(0.14), "wave1")
          .addLabel("wave2", 0.58)
          .fromTo(q('[data-wave="2"]'), { ...hidden }, drawn(0.14), "wave2")
          .addLabel("wave3", 0.66)
          .fromTo(q('[data-wave="3"]'), { ...hidden }, drawn(0.14), "wave3")
          .addLabel("levels", 0.82)
          .fromTo(q("[data-level]"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.1 }, "levels")
          .addLabel("criticalPath", 0.8)
          .fromTo(q("[data-crit]"), { ...hidden }, drawn(0.14), "criticalPath");

        // Captions swap 1 → 2 → 3.
        const [c1, c2, c3] = q("[data-cap]");
        const out = { opacity: 0, y: -12, duration: 0.07, immediateRender: false };
        tl.fromTo(c1, { opacity: 1, y: 0 }, { ...out }, 0.22)
          .fromTo(c2, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.07 }, 0.29)
          .fromTo(c2, { opacity: 1, y: 0 }, { ...out }, 0.6)
          .fromTo(c3, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.07 }, 0.67);

        tl.fromTo(
          q("[data-rail]"),
          { scaleX: 0, transformOrigin: "left center" },
          { scaleX: 1, duration: 1 },
          0,
        );

        // next/font swaps can shift layout after first measure; re-measure the pin.
        document.fonts?.ready.then(() => ScrollTrigger.refresh());
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="how" className="relative">
      <div className="flex h-[min(100vh,920px)] items-center overflow-hidden">
        <div className="wrap grid w-full grid-cols-[minmax(0,4fr)_minmax(0,8fr)] items-center gap-14 pt-[72px] pb-10 narrow:grid-cols-[minmax(0,1fr)] narrow:content-center narrow:gap-6">
          <div className="flex flex-col gap-8">
            <h2 className="display text-[52px] leading-[1.02] font-bold tracking-[-0.03em] narrow:text-[36px]">
              From tangle to timetable.
            </h2>
            <div className="caps grid gap-[22px]">
              {CAPTIONS.map((text) => (
                <p
                  key={text}
                  data-cap
                  className="cap max-w-[34ch] text-[21px] leading-[1.5] text-ink-2 narrow:text-[18px]"
                >
                  {text}
                </p>
              ))}
            </div>
            <div aria-hidden="true" className="h-[3px] max-w-[320px] overflow-hidden rounded-[3px] bg-line-2">
              <div data-rail className="h-full bg-accent" />
            </div>
          </div>

          <div className="narrow:-order-1">
            <UntangleMap />
          </div>
        </div>
      </div>
    </section>
  );
}

function UntangleMap() {
  return (
    <svg
      viewBox="0 0 940 560"
      width="100%"
      role="img"
      aria-label="Ten modules untangle from a knot of crossing prerequisite lines into four ordered levels, with the critical path from SWE1010 to SWE4900 highlighted."
      className="block overflow-visible"
    >
      {/* Hidden in the finished state; the timeline fades it out from 1. */}
      <g data-tangle fill="none" stroke="#8C929C" strokeWidth="3" strokeLinecap="round" opacity="0">
        {TANGLE.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g className="mono" fontSize="13" fontWeight="500" fill="#6B707A" textAnchor="middle">
        {[120, 340, 560, 780].map((x, i) => (
          <text key={x} data-level x={x} y="72">
            Level {i + 1}
          </text>
        ))}
      </g>
      <g fill="none" stroke="#15171C" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
        {CLEAN.map(({ wave, d }) => (
          <path key={d} data-wave={wave} pathLength={1} d={d} />
        ))}
      </g>
      <path
        data-crit
        pathLength={1}
        d="M120 280 H780 V140"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g className="mono" fontSize="14" fontWeight="600" fill="#15171C" textAnchor="middle">
        {NODES.map(({ code, x, y, labelY = 40 }) => (
          <g key={code} transform={`translate(${x} ${y})`}>
            <g data-node>
              <circle r="14" fill="#FFFFFF" stroke="#15171C" strokeWidth="4" />
              <text y={labelY}>{code}</text>
            </g>
          </g>
        ))}
      </g>
    </svg>
  );
}
