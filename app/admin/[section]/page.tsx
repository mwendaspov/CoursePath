import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/app/ui";

// Prerequisites, Students and Reports have nav pills in the admin shell but
// no screen designs yet. Each says so plainly instead of returning a 404.
const SECTIONS: Record<string, { title: string; body: string }> = {
  prerequisites: {
    title: "Prerequisites",
    body: "A dedicated prerequisite editor isn't built yet. Edit a module's prerequisites from the Modules page, where every change is checked for loops.",
  },
  students: {
    title: "Students",
    body: "Student records aren't available yet. They arrive with the database connection.",
  },
  reports: {
    title: "Reports",
    body: "Department reports aren't built yet. Students can already export their own credit report.",
  },
};

export async function generateMetadata({ params }: PageProps<"/admin/[section]">): Promise<Metadata> {
  const { section } = await params;
  return { title: `${SECTIONS[section]?.title ?? "Admin"} | CoursePath admin` };
}

export default async function AdminSection({ params }: PageProps<"/admin/[section]">) {
  const { section } = await params;
  const s = SECTIONS[section];
  if (!s) notFound();
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col gap-7 px-10 pt-10 pb-14 narrow:gap-5 narrow:px-4 narrow:pt-6">
      <PageHeader title={s.title} />
      <Card className="flex max-w-[640px] flex-col items-start gap-3 p-7 narrow:p-5">
        <p className="m-0 text-[15px] leading-[1.55] text-ink-2">{s.body}</p>
        <Link href="/admin/modules" className="text-[14px] font-semibold no-underline">
          Go to Modules
        </Link>
      </Card>
    </main>
  );
}
