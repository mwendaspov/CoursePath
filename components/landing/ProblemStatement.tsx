"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

const STATEMENT =
  "One missed prerequisite in second year can push graduation back a full semester. The catalogue lists every rule, one module at a time. It never shows you the chain.";
const ACCENT_TAIL = 6;

export function ProblemStatement() {
  const root = useRef<HTMLParagraphElement>(null);
  const words = STATEMENT.split(" ");

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          ".word",
          { opacity: 0.14 },
          {
            opacity: 1,
            ease: "none",
            stagger: 0.1,
            scrollTrigger: { trigger: root.current, start: "top 75%", end: "bottom 45%", scrub: true },
          },
        );
      });
    },
    { scope: root },
  );

  return (
    <section className="wrap pt-[120px] pb-[160px]">
      <p
        ref={root}
        className="display max-w-[24ch] text-[56px] leading-[1.1] font-semibold tracking-[-0.03em] narrow:text-[34px]"
      >
        {words.map((word, i) => (
          <span key={i}>
            {i > 0 && " "}
            <span className={i >= words.length - ACCENT_TAIL ? "word text-accent" : "word"}>{word}</span>
          </span>
        ))}
      </p>
    </section>
  );
}
