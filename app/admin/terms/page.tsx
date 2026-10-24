import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";
import { AddTermButton, AdminTerms } from "@/components/admin/AdminTerms";
import { LoadStatus } from "@/components/app/LoadStatus";
import { PageHeader } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { listTerms } from "@/lib/data";

export const metadata: Metadata = { title: "Terms | CoursePath admin" };

export default async function AdminTermsPage() {
  await requireAdmin();
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col gap-7 px-10 pt-10 pb-14 narrow:gap-5 narrow:px-4 narrow:pt-6">
      <LoadStatus id="admin" loading="Loading terms" done="Terms loaded" />
      <PageHeader title="Terms" sub="Teaching dates and registration windows, from the USIU-Africa academic calendar." actions={<AddTermButton />} />
      <Suspense fallback={<AdminSkeleton />}>
        <TermList />
      </Suspense>
    </main>
  );
}

async function TermList() {
  return <AdminTerms terms={await listTerms()} />;
}
