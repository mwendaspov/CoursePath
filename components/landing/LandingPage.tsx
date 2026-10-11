import { ClosingCta } from "./ClosingCta";
import { FeatureBento } from "./FeatureBento";
import { Hero } from "./Hero";
import { PhotoRows } from "./PhotoRows";
import { ProblemStatement } from "./ProblemStatement";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { Untangle } from "./Untangle";

// Shared by `/` and by the direct `/sign-in` and `/sign-up` pages, which show
// the same pop-up over the landing page.
export function LandingPage() {
  return (
    <div className="w-full min-w-[360px] overflow-x-clip bg-bg text-ink">
      <SiteHeader />
      <main>
        <Hero />
        <PhotoRows />
        <ProblemStatement />
        <Untangle />
        <FeatureBento />
        <ClosingCta />
      </main>
      <SiteFooter />
    </div>
  );
}
