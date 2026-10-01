import { ClosingCta } from "@/components/landing/ClosingCta";
import { FeatureBento } from "@/components/landing/FeatureBento";
import { Hero } from "@/components/landing/Hero";
import { ProblemStatement } from "@/components/landing/ProblemStatement";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { Untangle } from "@/components/landing/Untangle";

export default function Home() {
  return (
    <div className="w-full min-w-[360px] overflow-x-clip bg-bg text-ink">
      <SiteHeader />
      <main>
        <Hero />
        <ProblemStatement />
        <Untangle />
        <FeatureBento />
        <ClosingCta />
      </main>
      <SiteFooter />
    </div>
  );
}
