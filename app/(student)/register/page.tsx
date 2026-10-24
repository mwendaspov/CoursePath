import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadStatus } from "@/components/app/LoadStatus";
import { PageHeader } from "@/components/app/ui";
import { RegisterSkeleton } from "@/components/register/RegisterSkeleton";
import { RegisterView } from "@/components/register/RegisterView";
import { requireStudent } from "@/lib/auth";
import { getPlan, getRegistrationDraft, getRegistrationModules, getRegistrationWindow, getSections } from "@/lib/data";

export const metadata: Metadata = { title: "Register for modules | CoursePath" };

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  await requireStudent();
  const registration = await getRegistrationWindow();
  const { add } = await searchParams;
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col gap-7 px-10 pt-10 pb-14 narrow:gap-5 narrow:px-4 narrow:pt-6">
      <LoadStatus id="register" loading="Loading modules" done="Modules loaded" />
      <PageHeader title="Register for modules" sub={`${registration.term}. Prerequisites are checked before anything is saved.`} />
      <Suspense fallback={<RegisterSkeleton />}>
        <RegisterContent add={typeof add === "string" ? add : null} />
      </Suspense>
    </main>
  );
}

async function RegisterContent({ add }: { add: string | null }) {
  const [modules, sections, draft, registration, plan] = await Promise.all([
    getRegistrationModules(),
    getSections(),
    getRegistrationDraft(),
    getRegistrationWindow(),
    getPlan(),
  ]);
  return <RegisterView modules={modules} sections={sections} draft={draft} registration={registration} plan={plan} add={add} />;
}
