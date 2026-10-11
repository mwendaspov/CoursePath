"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { ArrowRight } from "./icons";
import { ADVISOR_PHOTO, STUDENT_PHOTO } from "./photos";
import { RouteMap } from "./RouteMap";

const tile = "relative aspect-square w-full max-w-[460px] overflow-hidden rounded-[40px] narrow:max-w-none narrow:rounded-[28px]";

/** Square tile on the left, a short pitch on the right. */
export function PhotoRows() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(root);

        q("[data-tile]").forEach((el) => {
          gsap.fromTo(
            el,
            { clipPath: "inset(10% 6% 0% 6% round 40px)", y: 40 },
            {
              clipPath: "inset(0% 0% 0% 0% round 40px)",
              y: 0,
              ease: "none",
              scrollTrigger: { trigger: el, start: "top 92%", end: "top 50%", scrub: true },
            },
          );
        });
        q("[data-zoom]").forEach((el) => {
          gsap.fromTo(
            el,
            { scale: 1.12 },
            { scale: 1, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom 40%", scrub: true } },
          );
        });

        // The route draws itself once the map tile is well on screen.
        const at = (el: Element) => Number(el.getAttribute("data-d") ?? 0) / 1000;
        const tl = gsap.timeline({
          defaults: { ease: "cp-ease" },
          scrollTrigger: { trigger: "[data-route-tile]", start: "top 65%", once: true },
        });
        q('[data-map="draw"]').forEach((el) => {
          tl.fromTo(el, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: "cp-ease-io" }, at(el));
        });
        q('[data-map="stop"]').forEach((el) => {
          tl.fromTo(el, { opacity: 0, scale: 0.9, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.42 }, at(el));
        });
        q('[data-map="rise"]').forEach((el) => {
          tl.fromTo(el, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.6 }, at(el));
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="wrap pt-12 pb-[140px]">
      <div className="mx-auto flex max-w-[1060px] flex-col gap-[120px] narrow:gap-20">
        <Row
          media={
            <div data-tile data-route-tile className={`${tile} panel flex flex-col justify-center gap-6 border border-edge p-7`}>
              <RouteMap />
              <Legend />
            </div>
          }
          title="Your degree, drawn as a route."
          body="Every module sits where your advising form places it, joined to what it needs and what it opens."
          link={{ href: "#how", label: "See how it works" }}
        />
        <Row
          media={<Photo {...STUDENT_PHOTO} />}
          title="Know what you can take before registration opens."
          body="The modules open to you this semester are marked the moment you sign in, so you arrive with a plan."
          link={{ href: "/sign-up", label: "Map my degree" }}
        />
        <Row
          media={<Photo {...ADVISOR_PHOTO} />}
          title="Advising that starts on the same page."
          body="Your course advisor sees the route and credit report you see, so the meeting goes to choices instead of tracing rules by hand."
          link={{ href: "#features", label: "See what advisors get" }}
        />
      </div>
    </section>
  );
}

function Row({ media, title, body, link }: { media: ReactNode; title: string; body: string; link: { href: string; label: string } }) {
  const external = !link.href.startsWith("#");
  const linkClass =
    "group inline-flex items-center gap-2 text-[16px] font-semibold text-ink no-underline underline-offset-[6px] hover:text-ink hover-fine:underline";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-16 narrow:grid-cols-[minmax(0,1fr)] narrow:gap-8">
      {media}
      <div className="flex max-w-[400px] flex-col items-start gap-5">
        <h2 className="display text-[44px] leading-[1.04] font-bold tracking-[-0.03em] narrow:text-[34px]">{title}</h2>
        <p className="text-[18px] leading-[1.55] text-ink-2">{body}</p>
        {external ? (
          <Link className={linkClass} href={link.href}>
            {link.label} <ArrowRight />
          </Link>
        ) : (
          <a className={linkClass} href={link.href}>
            {link.label} <ArrowRight />
          </a>
        )}
      </div>
    </div>
  );
}

function Photo({ src, alt, position }: (typeof STUDENT_PHOTO)) {
  return (
    <div data-tile className={`${tile} bg-[#DDE0E3]`}>
      <div data-zoom className="absolute inset-0">
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(max-width: 860px) 100vw, 460px"
          placeholder="blur"
          style={{ objectPosition: position }}
          className="object-cover"
        />
      </div>
    </div>
  );
}

function Legend() {
  return (
    <p className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] text-ink-2">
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
      <span className="basis-full text-[13px] text-ink-3">Sample route. Module codes are illustrative.</span>
    </p>
  );
}
