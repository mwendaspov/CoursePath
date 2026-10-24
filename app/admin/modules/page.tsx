import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminActions, AdminModules } from "@/components/admin/AdminModules";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";
import { LoadStatus } from "@/components/app/LoadStatus";
import { PageHeader } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { getManagedProgramme, listModules } from "@/lib/data";

export const metadata: Metadata = { title: "Modules | CoursePath admin" };

export default async function AdminModulesPage() {
  await requireAdmin();
  const programme = await getManagedProgramme();
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col gap-7 px-10 pt-10 pb-14 narrow:gap-5 narrow:px-4 narrow:pt-6">
      <LoadStatus id="admin" loading="Loading modules" done="Modules loaded" />
      <PageHeader
        title="Modules"
        sub={`${programme} catalogue. Changes reach every student's map straight away.`}
        actions={<AdminActions />}
      />
      <Suspense fallback={<AdminSkeleton />}>
        <Catalogue />
      </Suspense>
    </main>
  );
}

async function Catalogue() {
  return <AdminModules modules={await listModules()} />;
}
