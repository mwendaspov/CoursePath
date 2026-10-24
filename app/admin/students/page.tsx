import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";
import { AdminStudents } from "@/components/admin/AdminStudents";
import { LoadStatus } from "@/components/app/LoadStatus";
import { PageHeader } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { getManagedProgramme, listStudents } from "@/lib/data";

export const metadata: Metadata = { title: "Students | CoursePath admin" };

export default async function AdminStudentsPage() {
  await requireAdmin();
  const programme = await getManagedProgramme();
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col gap-7 px-10 pt-10 pb-14 narrow:gap-5 narrow:px-4 narrow:pt-6">
      <LoadStatus id="admin" loading="Loading students" done="Students loaded" />
      <PageHeader title="Students" sub={`Everyone with a CoursePath account in ${programme}, and how far each one has got.`} />
      <Suspense fallback={<AdminSkeleton />}>
        <StudentList />
      </Suspense>
    </main>
  );
}

async function StudentList() {
  return <AdminStudents students={await listStudents()} />;
}
