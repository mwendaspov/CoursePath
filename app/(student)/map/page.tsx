import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadStatus } from "@/components/app/LoadStatus";
import { PageHeader } from "@/components/app/ui";
import { MapSkeleton } from "@/components/map/MapSkeleton";
import { MapToggle } from "@/components/map/MapToggle";
import { MapView } from "@/components/map/MapView";
import { getSessionUser } from "@/lib/auth";
import { getCriticalPath, getPlan, getStudentModules } from "@/lib/data";

export const metadata: Metadata = { title: "Prerequisite map | CoursePath" };

export default async function MapPage() {
  const user = (await getSessionUser())!;
  const programme = user.programme ?? "Your programme";
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col gap-7 px-10 pt-10 pb-14 narrow:gap-5 narrow:px-4 narrow:pt-6">
      <LoadStatus id="map" loading="Loading your prerequisite map" done="Prerequisite map loaded" />
      <PageHeader
        title="Prerequisite map"
        sub={`${programme}. Select a module to see what it needs and what it opens.`}
        actions={<MapToggle />}
      />
      <Suspense fallback={<MapSkeleton />}>
        <MapContent programme={programme} />
      </Suspense>
    </main>
  );
}

async function MapContent({ programme }: { programme: string }) {
  const [modules, criticalPath, plan] = await Promise.all([getStudentModules(), getCriticalPath(), getPlan()]);
  // With nothing chosen, show the first locked module on the critical path: the next gate.
  const defaultSelected = criticalPath.find((c) => modules.find((m) => m.code === c)?.state === "locked") ?? null;
  return <MapView modules={modules} criticalPath={criticalPath} plan={plan} programme={programme} defaultSelected={defaultSelected} />;
}
