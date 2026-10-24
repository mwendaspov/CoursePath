import Link from "next/link";
import { AlertIcon, CheckIcon } from "@/components/app/icons";
import { Loaded } from "@/components/app/LoadStatus";
import { Card, CardTitle, Code, Hint } from "@/components/app/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DemandRow, DepartmentReport } from "@/lib/types";
import { DemandCsvButton } from "./DemandCsvButton";

/** Seats still free against students who could take it; negative is a shortfall. */
export const seatsLeft = (d: DemandRow) => d.seats - d.registered;
export const shortfall = (d: DemandRow) => Math.max(0, d.ready - Math.max(0, seatsLeft(d)));

/** Shortfalls first (largest first), then by how many students could take it. */
function byNeed(a: DemandRow, b: DemandRow) {
  return shortfall(b) - shortfall(a) || b.ready - a.ready || a.code.localeCompare(b.code);
}

export function AdminReports({ report }: { report: DepartmentReport }) {
  const demand = [...report.demand].sort(byNeed);
  const short = demand.filter((d) => shortfall(d) > 0);

  return (
    <div className="flex flex-col gap-5">
      <Loaded id="admin" />
      <section aria-label="Students by class level" className="grid grid-cols-5 gap-4 narrow:grid-cols-2">
        <Tile label="Students" value={report.students} note={report.unfinished ? `${report.unfinished} more still to finish their profile` : "All profiles finished"} />
        {report.byLevel.map((l) => (
          <Tile key={l.level} label={l.level} value={l.count} />
        ))}
      </section>

      <Card aria-labelledby="dm-h" className="overflow-hidden">
        <div className="flex flex-wrap items-end justify-between gap-4 p-6 pb-4 narrow:p-5 narrow:pb-4">
          <div className="flex max-w-[72ch] flex-col gap-1.5">
            <CardTitle id="dm-h">{report.term ? `Demand for ${report.term}` : "Demand for next term"}</CardTitle>
            <p className="m-0 text-[14px] leading-[1.5] text-ink-2">
              Students who meet every rule for a module and haven&apos;t passed or registered for it, against the seats offered
              {report.term ? ` in ${report.term}` : ""}.{" "}
              {short.length ? `${short.length} module${short.length === 1 ? " needs" : "s need"} more seats.` : demand.length ? "Every module has enough seats." : ""}
            </p>
          </div>
          {demand.length > 0 && <DemandCsvButton rows={demand} term={report.term} />}
        </div>
        {!report.term && (
          <p className="m-0 border-t border-edge px-6 py-3.5 text-[14px] text-ink-2 narrow:px-5">
            There are no terms yet, so there are no seats to compare against.{" "}
            <Link href="/admin/terms?edit=new" className="font-semibold no-underline">
              Add a term
            </Link>
          </p>
        )}
        <Table className="min-w-[720px]">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Module</TableHead>
              <TableHead scope="col" className="text-right">
                Could take it
              </TableHead>
              <TableHead scope="col" className="text-right">
                Registered
              </TableHead>
              <TableHead scope="col" className="text-right">
                Sections
              </TableHead>
              <TableHead scope="col" className="text-right">
                Seats left
              </TableHead>
              <TableHead scope="col">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {demand.map((d) => (
              <TableRow key={d.code}>
                <TableCell>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <Code>{d.code}</Code>
                    <span className="text-[13px] leading-[1.4] text-ink-2">{d.title}</span>
                  </span>
                </TableCell>
                <TableCell className="text-right tabular-nums">{d.ready}</TableCell>
                <TableCell className="text-right tabular-nums">{d.registered}</TableCell>
                <TableCell className="text-right tabular-nums">{d.sections}</TableCell>
                <TableCell className="text-right tabular-nums">{d.sections ? Math.max(0, seatsLeft(d)) : "–"}</TableCell>
                <TableCell>
                  <Status row={d} />
                </TableCell>
              </TableRow>
            ))}
            {demand.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-hint">
                  {report.students ? "No student can take anything new yet." : "No students have finished their profile yet."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <div className="border-t border-edge px-6 py-3.5 narrow:px-5">
          <Hint>
            &ldquo;Could take it&rdquo; follows the same rules as each student&apos;s map: prerequisites and grades, placement exams, class standing and the
            attempt limit. Add sections from the{" "}
            <Link href="/admin/sections" className="font-semibold no-underline">
              Sections
            </Link>{" "}
            page.
          </Hint>
        </div>
      </Card>
    </div>
  );
}

function Tile({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <Card className="flex flex-col gap-1.5 p-5">
      <span className="text-[14px] font-semibold text-ink-2">{label}</span>
      <span className="display text-[34px] leading-none font-bold tracking-[-0.02em] tabular-nums">{value}</span>
      {note && <Hint>{note}</Hint>}
    </Card>
  );
}

function Status({ row }: { row: DemandRow }) {
  const short = shortfall(row);
  if (row.ready > 0 && row.sections === 0) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-danger-ink">
        <AlertIcon size={16} />
        No section offered
      </span>
    );
  }
  if (short > 0) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-danger-ink">
        <AlertIcon size={16} />
        Short by {short} seat{short === 1 ? "" : "s"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[14px] text-ink-2">
      <CheckIcon size={16} />
      Enough seats
    </span>
  );
}
