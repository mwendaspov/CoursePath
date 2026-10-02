"use client";

import { useState } from "react";
import { DownloadIcon, PrintIcon } from "@/components/app/icons";
import { PendingDots } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import type { ReportData } from "./Report";

/** Print (the browser's print dialog) and Export PDF (@react-pdf/renderer, loaded on demand). */
export function ReportActions({ data, student }: { data: Promise<ReportData>; student: { name: string; studentId: string; programme: string } }) {
  const [exporting, setExporting] = useState(false);

  async function exportPdf() {
    setExporting(true);
    try {
      const [{ pdf }, { CreditReportPdf }, report] = await Promise.all([import("@react-pdf/renderer"), import("./CreditReportPdf"), data]);
      const blob = await pdf(<CreditReportPdf report={report} student={student} />).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `coursepath-credit-report-${student.studentId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <Button variant="ghost" onClick={() => window.print()}>
        <PrintIcon size={18} />
        Print
      </Button>
      <Button onClick={exportPdf} disabled={exporting} aria-busy={exporting || undefined}>
        <DownloadIcon size={18} />
        {exporting ? (
          <>
            Exporting
            <PendingDots />
          </>
        ) : (
          "Export PDF"
        )}
      </Button>
    </>
  );
}
