import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";
import { AddSectionButton, AdminSections } from "@/components/admin/AdminSections";
import { LoadStatus } from "@/components/app/LoadStatus";
import { Card, PageHeader } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { listSectionModules, listSections, listTerms } from "@/lib/data";

export const metadata: Metadata = { title: "Sections | CoursePath admin" };

export default async function AdminSectionsPage({ searchParams }: PageProps<"/admin/sections">) {
  await requireAdmin();
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col gap-7 px-10 pt-10 pb-14 narrow:gap-5 narrow:px-4 narrow:pt-6">
      <LoadStatus id="admin" loading="Loading sections" done="Sections loaded" />
      <PageHeader title="Sections" sub="Teaching groups for each term, with their weekly classes. Students register into these." actions={<AddSectionButton />} />
      <Suspense fallback={<AdminSkeleton />}>
        <SectionList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function SectionList({ searchParams }: { searchParams: PageProps<"/admin/sections">["searchParams"] }) {
  const [{ term: asked }, terms] = await Promise.all([searchParams, listTerms()]);
  if (!terms.length) {
    return (
      <Card className="flex max-w-[640px] flex-col items-start gap-3 p-7 narrow:p-5">
        <p className="m-0 text-[15px] leading-[1.55] text-ink-2">Sections belong to a term, and there are no terms yet.</p>
        <Link href="/admin/terms?edit=new" className="text-[14px] font-semibold no-underline">
          Add a term
        </Link>
      </Card>
    );
  }
  // Open on the asked-for term, else the one registering now, else the next one, else the latest.
  const term =
    terms.find((t) => String(t.id) === asked) ??
    terms.find((t) => t.status === "registration") ??
    terms.find((t) => t.status === "upcoming") ??
    terms.at(-1)!;
  const [sections, modules] = await Promise.all([listSections(term.id), listSectionModules()]);
  return <AdminSections key={term.id} term={term} terms={terms} sections={sections} modules={modules} />;
}
