"use client";

import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger, CustomEase);
  // Same curves as the --ease and --ease-io tokens in globals.css.
  CustomEase.create("cp-ease", "0.23,1,0.32,1");
  CustomEase.create("cp-ease-io", "0.77,0,0.175,1");
}

export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

export { gsap, ScrollTrigger, useGSAP };
