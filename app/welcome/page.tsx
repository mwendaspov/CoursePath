import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signOutAction } from "@/app/actions";
import { LogoMark } from "@/components/app/icons";
import { WelcomeForm } from "@/components/welcome/WelcomeForm";
import { getSessionUser, homeFor } from "@/lib/auth";
import { getOnboardingOptions } from "@/lib/data";

export const metadata: Metadata = { title: "Finish your profile | CoursePath" };

export default async function WelcomePage() {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in?next=/welcome");
  if (homeFor(user) !== "/welcome") redirect(homeFor(user));
  const firstName = user.name.split(" ")[0];
  const options = await getOnboardingOptions();

  return (
    <div className="min-h-screen bg-bg text-ink">
      <header className="border-b border-edge bg-bg">
        <div className="mx-auto flex h-[72px] max-w-[1360px] items-center justify-between gap-6 px-10 narrow:px-4">
          <span className="flex items-center gap-2.5">
            <LogoMark />
            <span className="display text-[20px] font-bold tracking-[-0.02em]">CoursePath</span>
          </span>
          <form action={signOutAction} className="min-w-0 text-[14px] text-ink-2">
            <span className="narrow:hidden">Signed in as {user.email}. </span>
            <button type="submit" className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-accent hover-fine:text-accent-ink">
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,520px)_minmax(0,1fr)] items-start gap-16 px-10 pt-12 pb-14 narrow:grid-cols-1 narrow:gap-10 narrow:px-4 narrow:pt-8">
        <WelcomeForm firstName={firstName} options={options} />
        <MapPreview />
      </main>
    </div>
  );
}

/** Empty state: faint dashed modules until a programme is chosen. */
function MapPreview() {
  return (
    <aside
      aria-labelledby="pv-h"
      className="sticky top-6 flex flex-col gap-4 rounded-[20px] border border-edge bg-card p-6 narrow:static"
    >
      <div className="flex items-center justify-between">
        <h2 id="pv-h" className="m-0 text-[16px] font-semibold">
          Your map
        </h2>
        <span className="inline-flex h-[26px] items-center rounded-full bg-hairline px-2.5 text-[12px] font-semibold text-ink-2">
          Preview
        </span>
      </div>
      <div className="dots-app relative rounded-[14px] p-5">
        <svg viewBox="0 0 640 420" width="100%" aria-hidden="true" className="block">
          <g fill="none" stroke="#D3D6DB" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round">
            <path d="M150 80 H230" />
            <path d="M150 80 C190 80, 190 200, 230 200" />
            <path d="M390 80 H470" />
            <path d="M390 200 C430 200, 430 80, 470 80" />
            <path d="M150 320 H230" />
            <path d="M390 320 C430 320, 430 200, 470 200" />
          </g>
          <g fill="#FFFFFF" stroke="#D3D6DB" strokeWidth="2" strokeDasharray="6 6">
            <rect x="10" y="56" width="140" height="48" rx="24" />
            <rect x="10" y="176" width="140" height="48" rx="24" />
            <rect x="10" y="296" width="140" height="48" rx="24" />
            <rect x="230" y="56" width="160" height="48" rx="24" />
            <rect x="230" y="176" width="160" height="48" rx="24" />
            <rect x="230" y="296" width="160" height="48" rx="24" />
            <rect x="470" y="56" width="160" height="48" rx="24" />
            <rect x="470" y="176" width="160" height="48" rx="24" />
          </g>
        </svg>
        <div className="absolute inset-0 grid place-items-center p-4">
          <p className="m-0 max-w-[32ch] rounded-[14px] bg-white px-[18px] py-3.5 text-center text-[14px] leading-[1.5] text-ink-2 shadow-[0_8px_24px_-12px_rgba(21,23,28,.25)]">
            Choose your programme and tick what you&apos;ve passed, and your map fills in with what opens next.
          </p>
        </div>
      </div>
      <p className="m-0 text-[13px] leading-[1.45] text-hint">
        Wrong module showing as passed? You can correct it on the map later.
      </p>
    </aside>
  );
}
