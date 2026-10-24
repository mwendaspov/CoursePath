import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminReports } from "@/components/admin/AdminReports";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";
import { LoadStatus } from "@/components/app/LoadStatus";
import { PageHeader } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { getDepartmentReport } from "@/lib/data";

export const metadata: Metadata = { title: "Reports | CoursePath admin" };

export default async function AdminReportsPage() {
  await requireAdmin();
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col gap-7 px-10 pt-10 pb-14 narrow:gap-5 narrow:px-4 narrow:pt-6">
      <LoadStatus id="admin" loading="Loading reports" done="Reports loaded" />
      <PageHeader title="Reports" sub="Where students are in the programme, and where next term needs more seats." />
      <Suspense fallback={<AdminSkeleton />}>
        <ReportBody />
      </Suspense>
    </main>
  );
}

async function ReportBody() {
  return <AdminReports report={await getDepartmentReport()} />;
}
