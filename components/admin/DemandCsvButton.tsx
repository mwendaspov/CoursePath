"use client";

import { DownloadIcon } from "@/components/app/icons";
import { Button } from "@/components/ui/button";
import type { DemandRow } from "@/lib/types";
import { formatCode } from "@/lib/utils";

const cell = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

/** The demand table as a CSV file, for the department's timetabling. */
export function DemandCsvButton({ rows, term }: { rows: DemandRow[]; term: string | null }) {
  function download() {
    const header = ["Module", "Title", "Could take it", "Registered", "Sections", "Seats", "Seats left", "Short by"];
    const lines = rows.map((d) => {
      const left = d.seats - d.registered;
      return [formatCode(d.code), d.title, d.ready, d.registered, d.sections, d.seats, Math.max(0, left), Math.max(0, d.ready - Math.max(0, left))];
    });
    const csv = [header, ...lines].map((l) => l.map(cell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `coursepath-demand-${(term ?? "next-term").toLowerCase().replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <Button variant="ghost" size="sm" onClick={download}>
      <DownloadIcon size={16} />
      Download CSV
    </Button>
  );
}
