"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { resetStudentPasswordAction, studentDetailAction } from "@/app/actions";
import { CheckIcon, CloseIcon, SearchIcon } from "@/components/app/icons";
import { Loaded } from "@/components/app/LoadStatus";
import { Card, Code, Hint, inputClass, PendingDots } from "@/components/app/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { AdminStudent, AdminStudentDetail } from "@/lib/types";
import { setParam } from "@/lib/url";
import { cn } from "@/lib/utils";
import { formatDate } from "./dates";
import { Problem } from "./AdminTerms";

const SIGN_IN = { password: "Email", google: "Google" } as const;

export function AdminStudents({ students }: { students: AdminStudent[] }) {
  const selected = useSearchParams().get("student");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter(
      (s) => !q || s.name.toLowerCase().includes(q) || s.email.includes(q) || (s.studentNumber ?? "").includes(q),
    );
  }, [students, query]);

  const student = students.find((s) => s.id === selected) ?? null;
  const unfinished = students.filter((s) => !s.studentNumber).length;

  return (
    <div className="grid grid-cols-12 items-start gap-5 narrow:grid-cols-1 narrow:gap-4">
      <Loaded id="admin" />
      <Card aria-label="Students" className="col-span-8 overflow-hidden narrow:col-span-1">
        <div className="p-4">
          <div className="relative">
            <label htmlFor="st-q" className="sr-only">
              Search students
            </label>
            <span className="pointer-events-none absolute top-1/2 left-3.5 flex -translate-y-1/2 text-hint">
              <SearchIcon size={18} />
            </span>
            <input
              id="st-q"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, email or student ID"
              className={cn(inputClass, "h-[42px] pl-[42px]")}
            />
          </div>
        </div>
        <Table className="min-w-[680px]">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Student</TableHead>
              <TableHead scope="col">Student ID</TableHead>
              <TableHead scope="col">Class level</TableHead>
              <TableHead scope="col">Units passed</TableHead>
              <TableHead scope="col">Registered</TableHead>
              <TableHead scope="col">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((s) => {
              const isOpen = s.id === selected;
              return (
                <TableRow key={s.id} data-state={isOpen ? "selected" : undefined}>
                  <TableCell>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-semibold">{s.name}</span>
                      <span className="text-[13px] text-ink-2">{s.email}</span>
                    </span>
                  </TableCell>
                  <TableCell>{s.studentNumber ? <Code>{s.studentNumber}</Code> : <Hint>Not set</Hint>}</TableCell>
                  <TableCell>{s.classLevel ? <Badge variant="locked">{s.classLevel}</Badge> : <Badge variant="ready">Profile not finished</Badge>}</TableCell>
                  <TableCell>
                    <span className="mono text-[14px] tabular-nums">
                      {s.unitsPassed} / {s.unitsRequired}
                    </span>
                  </TableCell>
                  <TableCell className="tabular-nums">{s.registered}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`View ${s.name}`}
                      aria-pressed={isOpen}
                      className={cn(isOpen && "text-accent")}
                      onClick={() => setParam("student", s.id)}
                    >
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-hint">
                  {students.length ? "No students match. Try another name, email or ID." : "No students have signed up yet."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <div className="border-t border-edge px-4 py-3.5">
          <Hint>
            {students.length} student accounts
            {unfinished ? `, ${unfinished} still to finish their profile` : ""}. Units count every module passed, before and since CoursePath.
          </Hint>
        </div>
      </Card>

      {student ? (
        <StudentPanel key={student.id} student={student} onClose={() => setParam("student", null)} />
      ) : (
        <Card as="aside" aria-label="Student details" className="col-span-4 flex flex-col gap-2 p-6 narrow:col-span-1 narrow:p-5">
          <h2 className="m-0 text-[17px] font-semibold">Student details</h2>
          <p className="m-0 text-[14px] leading-[1.5] text-ink-2">
            Choose View on a row to see the student&apos;s progress by requirement, their placement exams and what they&apos;ve registered for. You
            can also give them a temporary password from there.
          </p>
        </Card>
      )}
    </div>
  );
}

function StudentPanel({ student, onClose }: { student: AdminStudent; onClose: () => void }) {
  const [detail, setDetail] = useState<AdminStudentDetail | null | undefined>(undefined);

  useEffect(() => {
    let live = true;
    studentDetailAction(student.id).then((d) => live && setDetail(d));
    return () => {
      live = false;
    };
  }, [student.id]);

  return (
    <Card as="aside" aria-labelledby="sd-h" className="col-span-4 flex flex-col gap-[22px] p-6 narrow:col-span-1 narrow:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="sd-h" className="m-0 text-[17px] font-semibold">
            {student.name}
          </h2>
          <span className="text-[14px] break-all text-ink-2">{student.email}</span>
        </div>
        <Button variant="icon" size="icon" aria-label="Close student details" onClick={onClose}>
          <CloseIcon size={16} />
        </Button>
      </div>

      <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2 text-[14px]">
        <dt className="text-ink-2">Student ID</dt>
        <dd className="m-0">{student.studentNumber ? <Code>{student.studentNumber}</Code> : "Not set"}</dd>
        <dt className="text-ink-2">Class level</dt>
        <dd className="m-0">{student.classLevel ?? "Not worked out yet"}</dd>
        <dt className="text-ink-2">Signs in with</dt>
        <dd className="m-0">{student.signIn.length ? student.signIn.map((m) => SIGN_IN[m]).join(" and ") : "No sign-in method yet"}</dd>
        <dt className="text-ink-2">Joined</dt>
        <dd className="m-0">{formatDate(student.joined)}</dd>
      </dl>

      {detail === undefined ? (
        <div className="flex flex-col gap-3" aria-hidden="true">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-2 w-full" />
        </div>
      ) : detail === null ? (
        <p className="m-0 text-[14px] leading-[1.5] text-ink-2">
          {student.name.split(" ")[0]} hasn&apos;t finished their profile. CoursePath asks for their student ID and the modules they&apos;ve passed
          the next time they sign in.
        </p>
      ) : (
        <Detail detail={detail} />
      )}

      <PasswordReset student={student} />
    </Card>
  );
}

function Detail({ detail }: { detail: AdminStudentDetail }) {
  return (
    <>
      <section aria-labelledby="sd-rq" className="flex flex-col gap-4">
        <h3 id="sd-rq" className="m-0 text-[15px] font-semibold">
          By requirement
        </h3>
        {detail.byRequirement.map((r, i) => (
          <div key={r.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1.5">
            <span className="text-[14px]">{r.label}</span>
            <span className="mono text-[13px] tabular-nums">
              {r.completed} / {r.required}
            </span>
            <div
              className="col-span-full flex h-2 overflow-hidden rounded-[5px] bg-track"
              role="img"
              aria-label={`${r.label}: ${r.completed} of ${r.required} credits${r.inProgress ? `, ${r.inProgress} in progress` : ""}`}
            >
              {r.completed > 0 && <div className="grow-x h-full bg-ink" style={{ "--d": i, width: `${(r.completed / r.required) * 100}%` } as CSSProperties} />}
              {r.inProgress > 0 && (
                <div className="grow-x h-full bg-accent" style={{ "--d": i + 3, width: `${(r.inProgress / r.required) * 100}%` } as CSSProperties} />
              )}
            </div>
          </div>
        ))}
      </section>

      <section aria-labelledby="sd-pl" className="flex flex-col gap-2.5">
        <h3 id="sd-pl" className="m-0 text-[15px] font-semibold">
          Placement exams
        </h3>
        <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[14px]">
          {detail.placements.map((p) => (
            <li key={p.name} className="flex items-center justify-between gap-3">
              <span>{p.name}</span>
              {p.cleared ? (
                <span className="inline-flex items-center gap-1.5 text-ink">
                  <CheckIcon size={16} />
                  {p.cleared === "exam" ? "Passed the exam" : "Took the remedial course"}
                </span>
              ) : (
                <Hint>Not cleared</Hint>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="sd-rg" className="flex flex-col gap-2.5">
        <h3 id="sd-rg" className="m-0 text-[15px] font-semibold">
          Registered
        </h3>
        {detail.registrations.length ? (
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[14px]">
            {detail.registrations.map((r) => (
              <li key={`${r.code}-${r.term}`} className="flex flex-col gap-0.5">
                <span>
                  <Code>{r.code}</Code> <span className="text-ink-2">section {r.section}, {r.term}</span>
                </span>
                <span className="text-[13px] text-ink-2">{r.title}</span>
              </li>
            ))}
          </ul>
        ) : (
          <Hint>Nothing registered right now.</Hint>
        )}
      </section>
    </>
  );
}

/** Two steps: ask, then show the temporary password once. */
function PasswordReset({ student }: { student: AdminStudent }) {
  const first = student.name.split(" ")[0];
  const [step, setStep] = useState<"idle" | "confirm" | "busy" | "done">("idle");
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function reset() {
    setStep("busy");
    setProblem(null);
    try {
      const result = await resetStudentPasswordAction(student.id);
      setPassword(result.password);
      setStep("done");
    } catch {
      setProblem("The password couldn't be changed. Try again.");
      setStep("confirm");
    }
  }

  if (step === "done") {
    return (
      <div role="status" className="flex flex-col gap-3 rounded-[14px] bg-accent-tint p-4 text-[14px] leading-[1.5] text-accent-ink">
        <p className="m-0 font-semibold">Temporary password for {first}</p>
        <div className="flex items-center justify-between gap-3 rounded-[10px] bg-white px-3.5 py-2.5">
          <span className="mono text-[16px] font-semibold tracking-[0.04em] text-ink">{password}</span>
          <Button
            size="sm"
            variant="ghost"
            onClick={async () => {
              await navigator.clipboard.writeText(password);
              setCopied(true);
            }}
          >
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
        <p className="m-0">
          It&apos;s shown only once. Give it to {first} in person or from your USIU email. They&apos;ve been signed out everywhere, and can choose
          their own password with &ldquo;Forgot password?&rdquo; on the sign-in pop-up.
        </p>
      </div>
    );
  }

  if (step === "idle") {
    return (
      <div className="border-t border-hairline pt-4">
        <Button variant="ghost" size="sm" onClick={() => setStep("confirm")}>
          Give {first} a temporary password
        </Button>
      </div>
    );
  }

  return (
    <div role="group" aria-label="Give a temporary password" className="flex flex-col gap-3 rounded-[14px] border-[1.5px] border-edge p-4">
      {problem && <Problem>{problem}</Problem>}
      <p className="m-0 text-[14px] leading-[1.5] text-ink">
        Replace {first}&apos;s password with a temporary one? Their current password stops working and they&apos;re signed out on every device.
      </p>
      <div className="flex gap-2">
        <Button size="sm" disabled={step === "busy"} aria-busy={step === "busy" || undefined} onClick={reset}>
          {step === "busy" ? (
            <>
              Changing
              <PendingDots />
            </>
          ) : (
            "Give temporary password"
          )}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setStep("idle")}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
