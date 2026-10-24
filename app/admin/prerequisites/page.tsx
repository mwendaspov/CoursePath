import type { Metadata } from "next";
import { Suspense } from "react";
import { AddPrerequisiteButton, AdminPrerequisites } from "@/components/admin/AdminPrerequisites";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";
import { LoadStatus } from "@/components/app/LoadStatus";
import { PageHeader } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { getSearchIndex, listGrades, listPrerequisites } from "@/lib/data";

export const metadata: Metadata = { title: "Prerequisites | CoursePath admin" };

export default async function AdminPrerequisitesPage() {
  await requireAdmin();
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col gap-7 px-10 pt-10 pb-14 narrow:gap-5 narrow:px-4 narrow:pt-6">
      <LoadStatus id="admin" loading="Loading prerequisites" done="Prerequisites loaded" />
      <PageHeader
        title="Prerequisites"
        sub="Which modules need which, and the grade each one needs. Students' maps follow these rules."
        actions={<AddPrerequisiteButton />}
      />
      <Suspense fallback={<AdminSkeleton />}>
        <PrerequisiteList />
      </Suspense>
    </main>
  );
}

async function PrerequisiteList() {
  const [links, modules, grades] = await Promise.all([listPrerequisites(), getSearchIndex(), listGrades()]);
  return <AdminPrerequisites links={links} modules={[...modules].sort((a, b) => a.code.localeCompare(b.code))} grades={grades} />;
}
