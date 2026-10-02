import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardContent, DashboardSub, loadDashboard } from "@/components/dashboard/Dashboard";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { LoadStatus } from "@/components/app/LoadStatus";
import { Skeleton } from "@/components/ui/skeleton";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Dashboard | CoursePath" };

function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Africa/Nairobi" }).format(new Date()),
  );
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default async function DashboardPage() {
  const user = (await getSessionUser())!;
  const data = loadDashboard();
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col gap-6 px-10 pt-10 pb-14 narrow:px-4 narrow:pt-6">
      <LoadStatus id="dashboard" loading="Loading your dashboard" done="Dashboard loaded" />
      <div className="flex min-h-[70px] flex-col justify-end gap-2">
        <h1 className="h1 narrow:text-[30px]">
          {greeting()}, {user.name.split(" ")[0]}.
        </h1>
        <Suspense
          fallback={
            <span className="block pt-1.5 pb-1">
              <Skeleton className="h-3.5 w-[360px] max-w-full" />
            </span>
          }
        >
          <DashboardSub data={data} />
        </Suspense>
      </div>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent data={data} />
      </Suspense>
    </main>
  );
}
