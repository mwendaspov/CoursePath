"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { ArrowRight } from "./icons";
import { HERO_SLIDES } from "./photos";

const SLIDE_MS = 6000;

// data-hero marks what the load timeline animates; data-d is the start offset in ms.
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
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="top" className="px-4 pt-2 pb-24 narrow:px-2">
      <div className="mx-auto flex max-w-[1408px] flex-col items-center gap-12 rounded-[48px] bg-[radial-gradient(120%_70%_at_50%_0%,#FFFFFF_0%,#ECEDEA_100%)] px-6 pt-[88px] pb-14 narrow:gap-9 narrow:rounded-[32px] narrow:px-3 narrow:pt-14 narrow:pb-8">
        <div className="flex max-w-[860px] flex-col items-center gap-6 px-4 text-center">
          <h1
            data-hero="rise"
            className="display text-[76px] leading-[0.98] font-bold tracking-[-0.035em] narrow:text-[46px]"
          >
            Every prerequisite, on one map.
          </h1>
          <p data-hero="rise" data-d="90" className="max-w-[44ch] text-[20px] leading-[1.55] text-ink-2 narrow:text-[18px]">
            CoursePath draws your prerequisite chains as a route, so you and your advisor register for the right
            modules the first time.
          </p>
          <div data-hero="rise" data-d="180" className="flex flex-wrap justify-center gap-3">
            <Link className="btn btn-primary" href="/sign-up">
              Map my degree <ArrowRight />
            </Link>
            <a className="btn btn-ghost" href="#how">
              See how it works
            </a>
          </div>
        </div>

        <div data-hero="rise" data-d="240" className="w-full max-w-[880px]">
          <HeroCarousel />
        </div>
      </div>
    </section>
  );
}

const REDUCE = "(prefers-reduced-motion: reduce)";
function subscribeReduce(onChange: () => void) {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** Photo card that cross-fades every few seconds. Starts paused when the visitor prefers reduced motion. */
function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const reduce = useSyncExternalStore(subscribeReduce, () => window.matchMedia(REDUCE).matches, () => false);
  // null until the visitor presses pause or play.
  const [chosen, setChosen] = useState<boolean | null>(null);
  const playing = chosen ?? !reduce;
  const count = HERO_SLIDES.length;

  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % count), SLIDE_MS);
    return () => clearTimeout(id);
  }, [playing, index, count]);

  const go = (step: number) => setIndex((i) => (i + step + count) % count);
  const control =
    "grid size-11 place-items-center rounded-full bg-[#E3E5E8] text-ink transition-[background-color,transform] duration-200 active:scale-95 hover-fine:bg-[#D6D9DE]";

  return (
    <div role="region" aria-roledescription="carousel" aria-label="Students and advisors" className="flex flex-col items-center gap-7">
      <div
        aria-live={playing ? "off" : "polite"}
        className="relative aspect-[3/2] w-full overflow-hidden rounded-[44px] bg-[#DDE0E3] shadow-[0_1px_0_rgba(21,23,28,.05),0_40px_80px_-40px_rgba(21,23,28,.45)] narrow:aspect-[4/3] narrow:rounded-[28px]"
      >
        {HERO_SLIDES.map((slide, i) => (
          <div
            key={slide.alt}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            aria-hidden={i !== index}
            className={cn(
              "absolute inset-0 transition-opacity duration-[900ms] ease-out",
              i === index ? "opacity-100" : "opacity-0",
            )}
          >
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              sizes="(max-width: 860px) 100vw, 880px"
              placeholder="blur"
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "auto"}
              style={{ objectPosition: slide.position }}
              className={cn(
                "object-cover motion-safe:transition-transform motion-safe:duration-[7000ms] motion-safe:ease-out",
                i === index ? "scale-100" : "motion-safe:scale-[1.06]",
              )}
            />
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <button type="button" className={control} onClick={() => go(-1)} aria-label="Previous photo">
          <ChevronLeft size={20} strokeWidth={2.25} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={control}
          onClick={() => setChosen(!playing)}
          aria-label={playing ? "Pause photos" : "Play photos"}
        >
          {playing ? (
            <Pause size={17} strokeWidth={0} fill="currentColor" aria-hidden="true" />
          ) : (
            <Play size={17} strokeWidth={0} fill="currentColor" aria-hidden="true" className="translate-x-px" />
          )}
        </button>
        <button type="button" className={control} onClick={() => go(1)} aria-label="Next photo">
          <ChevronRight size={20} strokeWidth={2.25} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
