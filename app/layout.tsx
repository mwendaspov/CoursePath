import type { Metadata } from "next";
import { body, display, mono, roboto } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "CoursePath | Every prerequisite, on one map",
  description:
    "CoursePath draws your prerequisite chains as a route, so you register for the right modules the first time.",
};

export default function RootLayout({ children, modal }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${display.variable} ${body.variable} ${mono.variable} ${roboto.variable}`}
    >
      <body>
        {/* Without JS the GSAP timelines never run, so show the finished state. */}
        <noscript>
          <style>{`[data-hero],.word{opacity:1!important;stroke-dashoffset:0!important}`}</style>
        </noscript>
        {children}
        {modal}
      </body>
    </html>
  );
}
