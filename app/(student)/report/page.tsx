import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadStatus } from "@/components/app/LoadStatus";
import { PageHeader } from "@/components/app/ui";
import { loadReport, ReportContent, ReportUpdated } from "@/components/report/Report";
import { ReportActions } from "@/components/report/ReportActions";
import { ReportSkeleton } from "@/components/report/ReportSkeleton";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Credit report | CoursePath" };

export default async function ReportPage() {
  const user = (await getSessionUser())!;
  const student = { name: user.name, studentId: user.studentId ?? "", programme: user.programme ?? "" };
  const data = loadReport();
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col gap-7 px-10 pt-10 pb-14 narrow:gap-5 narrow:px-4 narrow:pt-6 print:p-0">
      <LoadStatus id="report" loading="Loading your credit report" done="Credit report loaded" />
      <PageHeader
        title="Credit report"
        sub={`${student.name}, student ID ${student.studentId}, ${student.programme}`}
        actions={
          <>
            <Suspense fallback={null}>
              <ReportUpdated data={data} />
            </Suspense>
            <span className="contents print:hidden">
              <ReportActions data={data} student={student} />
            </span>
          </>
        }
      />
      <Suspense fallback={<ReportSkeleton />}>
        <ReportContent data={data} />
      </Suspense>
    </main>
  );
}
