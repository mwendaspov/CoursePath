"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

const tile = "rounded-[28px] p-10 narrow:col-auto";
const tileTitle = "display text-[34px] leading-[1.05] font-bold tracking-[-0.025em]";
const tileBody = "text-[17px] leading-[1.55]";

export function FeatureBento() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.utils.toArray<HTMLElement>("[data-reveal]", root.current).forEach((el) => {
          gsap.fromTo(
            el,
            { clipPath: "inset(16% 0% 0% 0% round 28px)", opacity: 0.2, y: 48 },
            {
              clipPath: "inset(0% 0% 0% 0% round 28px)",
              opacity: 1,
              y: 0,
              ease: "none",
              scrollTrigger: { trigger: el, start: "top 90%", end: "top 55%", scrub: true },
            },
          );
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="features" className="wrap flex flex-col gap-12 pt-[160px] pb-[120px]">
      <div className="flex flex-col gap-4">
        <h2 className="display max-w-[18ch] text-[52px] leading-[1.02] font-bold tracking-[-0.03em]">
          Built around the week you register.
        </h2>
        <p className="max-w-[52ch] text-[19px] leading-[1.55] text-ink-2">
          Students see what they can take. Advisors see progress. Department admins keep the catalogue honest.
        </p>
      </div>

      <div className="grid grid-cols-12 gap-5 narrow:grid-cols-[minmax(0,1fr)]">
        <article
          data-reveal
          className={`${tile} col-span-7 flex min-h-[380px] flex-col justify-between gap-12 bg-accent text-white`}
        >
          <div className="flex flex-col gap-3">
            <h3 className={tileTitle}>Coloured by where you stand.</h3>
            <p className={`${tileBody} max-w-[42ch] text-[#DCE2FF]`}>
              Every module shows whether you have passed it, can take it now, or still need something first.
            </p>
          </div>
          <svg viewBox="0 0 560 110" width="100%" aria-hidden="true" className="block">
            <path d="M40 44 H520" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="10" strokeLinecap="round" />
            <path d="M40 44 H280" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
            <circle cx="40" cy="44" r="14" fill="#FFFFFF" />
            <circle cx="280" cy="44" r="30" fill="#FFFFFF" fillOpacity="0.18" />
            <circle cx="280" cy="44" r="16" fill="var(--accent)" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="520" cy="44" r="12" fill="var(--accent)" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="4" />
            <g
              fontSize="15"
              fontWeight="600"
              fill="#FFFFFF"
              textAnchor="middle"
              style={{ fontFamily: "var(--font-body), sans-serif" }}
            >
              <text x="40" y="100">Completed</text>
              <text x="280" y="100">Ready to take</text>
              <text x="520" y="100" fillOpacity="0.75">
                Locked
              </text>
            </g>
          </svg>
        </article>

        <article
          data-reveal
          className={`${tile} col-span-5 flex min-h-[380px] flex-col gap-8 border border-[#E2E4E8] bg-card`}
        >
          <div className="flex flex-col gap-3">
            <h3 className={tileTitle}>Blocked before it costs you.</h3>
            <p className={`${tileBody} max-w-[40ch] text-ink-2`}>
              Registration checks every prerequisite before a seat is taken.
            </p>
          </div>
          <form aria-label="Registration check example" className="flex flex-col gap-2">
            <label htmlFor="demo-module" className="text-[14px] font-semibold">
              Module code
            </label>
            <div className="flex gap-2.5">
              <input
                id="demo-module"
                className="mono h-12 min-w-0 grow rounded-[14px] border-2 border-danger bg-[#FFF7F5] px-4 text-[16px] text-ink"
                defaultValue="SWE4040"
                readOnly
                aria-invalid="true"
                aria-describedby="demo-error"
              />
              <button
                type="button"
                disabled
                className="h-12 rounded-full border-0 bg-[#E6E8EB] px-5 text-[15px] font-semibold text-[#5B606A]"
              >
                Register
              </button>
            </div>
            <p id="demo-error" className="text-[14px] leading-[1.5] text-danger-ink">
              SWE4040 needs SWE3030 first. SWE3030 is open to you this semester.
            </p>
          </form>
        </article>

        <article
          data-reveal
          className={`${tile} col-span-5 flex min-h-[360px] flex-col justify-between gap-10 bg-ink text-bg`}
        >
          <div className="flex flex-col gap-3">
            <h3 className={tileTitle}>A credit report your advisor can read.</h3>
            <p className={`${tileBody} max-w-[40ch] text-[#B9BDC4]`}>
              Credits by year, what is left, and a PDF to bring to advising.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <div aria-hidden="true" className="grid grid-cols-4 gap-1.5">
              <div className="h-3.5 rounded-[7px] bg-bg" />
              <div className="h-3.5 rounded-[7px] bg-bg" />
              <div className="h-3.5 rounded-[7px] bg-[linear-gradient(90deg,#F3F4F1_55%,transparent_55%)] shadow-[inset_0_0_0_1.5px_#5B606A]" />
              <div className="h-3.5 rounded-[7px] shadow-[inset_0_0_0_1.5px_#5B606A]" />
            </div>
            <div className="mono grid grid-cols-4 gap-1.5 text-[13px] text-[#B9BDC4]">
              <span>Year 1</span>
              <span>Year 2</span>
              <span>Year 3</span>
              <span>Year 4</span>
            </div>
            <p className="mt-1.5 text-[13px] text-[#8E939C]">Sample report layout</p>
          </div>
        </article>

        <article
          data-reveal
          className={`${tile} dots col-span-7 grid min-h-[360px] grid-cols-2 items-center gap-8 border border-[#E2E4E8] bg-card-2`}
        >
          <div className="flex flex-col gap-3">
            <h3 className={tileTitle}>Loops caught at the source.</h3>
            <p className={`${tileBody} max-w-[36ch] text-ink-2`}>
              When a department edits the catalogue, circular prerequisites are rejected before any student sees
              them.
            </p>
          </div>
          <div className="flex flex-col gap-4">
            <svg viewBox="0 0 280 200" width="100%" aria-hidden="true" className="block overflow-visible">
              <g fill="none" strokeWidth="5" strokeLinecap="round">
                <path d="M70 150 L140 40" stroke="#15171C" />
                <path d="M140 40 L210 150" stroke="#15171C" />
                <path d="M210 150 H70" stroke="#C2361C" strokeDasharray="2 10" />
              </g>
              <circle cx="140" cy="100" r="34" fill="#C2361C" fillOpacity="0.08" />
              <circle cx="70" cy="150" r="13" fill="#FFFFFF" stroke="#15171C" strokeWidth="4" />
              <circle cx="140" cy="40" r="13" fill="#FFFFFF" stroke="#15171C" strokeWidth="4" />
              <circle cx="210" cy="150" r="13" fill="#FFFFFF" stroke="#C2361C" strokeWidth="4" />
              <g className="mono" fontSize="13" fontWeight="600" fill="#15171C" textAnchor="middle">
                <text x="70" y="186">SWE3050</text>
                <text x="140" y="14">SWE3060</text>
                <text x="210" y="186" fill="#A82E17">
                  SWE3070
                </text>
              </g>
            </svg>
            <p className="rounded-[14px] border border-[#F0C9C0] bg-card px-3.5 py-3 text-[14px] leading-[1.45] text-danger-ink">
              Circular chain found. SWE3070 cannot require SWE3050.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
