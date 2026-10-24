"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { deleteTermAction, saveTermAction } from "@/app/actions";
import { ErrorSummary } from "@/components/app/form";
import { AlertIcon, CloseIcon, PencilIcon, PlusIcon } from "@/components/app/icons";
import { Loaded } from "@/components/app/LoadStatus";
import { SelectField } from "@/components/app/SelectField";
import { Card, Field, FieldError, Hint, inputClass, Label, PendingDots } from "@/components/app/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { termSchema, type TermValues } from "@/lib/schemas";
import type { AdminTerm } from "@/lib/types";
import { setParam } from "@/lib/url";
import { cn } from "@/lib/utils";
import { formatRange } from "./dates";

const SEASONS = [
  { value: "spring", label: "Spring" },
  { value: "summer", label: "Summer" },
  { value: "fall", label: "Fall" },
];
const STATUS: Record<AdminTerm["status"], { label: string; variant: "ready" | "enrolled" | "locked" | "done" }> = {
  registration: { label: "Registration open", variant: "ready" },
  now: { label: "Teaching now", variant: "enrolled" },
  upcoming: { label: "Upcoming", variant: "locked" },
  ended: { label: "Ended", variant: "done" },
};

export function AddTermButton() {
  return (
    <Button onClick={() => setParam("edit", "new")}>
      <PlusIcon size={18} />
      Add term
    </Button>
  );
}

export function AdminTerms({ terms }: { terms: AdminTerm[] }) {
  const editing = useSearchParams().get("edit");
  const term = editing && editing !== "new" ? (terms.find((t) => String(t.id) === editing) ?? null) : null;
  const open = editing === "new" || !!term;
  const saved = useSavedNote(editing);

  return (
    <div className="grid grid-cols-12 items-start gap-5 narrow:grid-cols-1 narrow:gap-4">
      <Loaded id="admin" />
      <Card aria-label="Terms" className="col-span-8 overflow-hidden narrow:col-span-1">
        <Table className="min-w-[640px]">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Term</TableHead>
              <TableHead scope="col">Classes</TableHead>
              <TableHead scope="col">Registration</TableHead>
              <TableHead scope="col">Sections</TableHead>
              <TableHead scope="col">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {terms.map((t) => {
              const isEditing = String(t.id) === editing;
              return (
                <TableRow key={t.id} data-state={isEditing ? "selected" : undefined}>
                  <TableCell>
                    <span className="flex flex-col items-start gap-1.5">
                      <span className="font-semibold">{t.name}</span>
                      <Badge variant={STATUS[t.status].variant}>{STATUS[t.status].label}</Badge>
                    </span>
                  </TableCell>
                  <TableCell>{formatRange(t.startsOn, t.endsOn)}</TableCell>
                  <TableCell>{formatRange(t.registrationOpensOn, t.registrationClosesOn)}</TableCell>
                  <TableCell className="tabular-nums">{t.sections}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="icon"
                      size="icon"
                      aria-label={isEditing ? `Editing ${t.name}` : `Edit ${t.name}`}
                      aria-pressed={isEditing}
                      className={cn(isEditing && "text-accent")}
                      onClick={() => setParam("edit", String(t.id))}
                    >
                      <PencilIcon size={16} />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {terms.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-hint">
                  No terms yet. Add the next one from the academic calendar.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <div className="border-t border-edge px-4 py-3.5">
          <Hint>Registration opens and closes on these dates for every student. Sections belong to a term.</Hint>
        </div>
      </Card>

      {open ? (
        <TermPanel key={editing} term={term} note={saved.note} setNote={saved.setNote} onClose={() => setParam("edit", null)} />
      ) : (
        <Card as="aside" aria-label="Edit a term" className="col-span-4 flex flex-col gap-2 p-6 narrow:col-span-1 narrow:p-5">
          <h2 className="m-0 text-[17px] font-semibold">Edit a term</h2>
          <p className="m-0 text-[14px] leading-[1.5] text-ink-2">
            Choose the pencil on a row to change its dates, or add the next term. Copy the dates from the USIU-Africa academic calendar.
          </p>
        </Card>
      )}
    </div>
  );
}

const ids = {
  season: "tm-season",
  year: "tm-year",
  startsOn: "tm-start",
  endsOn: "tm-end",
  registrationOpensOn: "tm-open",
  registrationClosesOn: "tm-close",
} as const;

type Note = { key: string; message: string } | null;

/** The "saved" line lives above the panel, so it survives the panel reopening on a row that was just added. */
export function useSavedNote(editing: string | null) {
  const [note, setNote] = useState<Note>(null);
  return { note: note && note.key === editing ? note.message : null, setNote };
}

/**
 * Re-reads the page's rows, then points the editor at `edit`: a row that was just
 * added, or null to close it after a delete. Changing the URL only once the rows
 * have arrived keeps the panel steady, and changing it mid-refresh makes Next.js
 * fall back to reloading the whole page.
 */
export function useRefresh() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const next = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (!pending && next.current !== undefined) {
      setParam("edit", next.current);
      next.current = undefined;
    }
  }, [pending]);
  // A deleted row's fresh data removes its panel before the effect above runs.
  useEffect(
    () => () => {
      if (next.current !== undefined) setParam("edit", next.current);
    },
    [],
  );
  return (edit?: string | null) => {
    next.current = edit;
    start(() => router.refresh());
  };
}

function TermPanel({
  term,
  note,
  setNote,
  onClose,
}: {
  term: AdminTerm | null;
  note: string | null;
  setNote: (note: Note) => void;
  onClose: () => void;
}) {
  const refresh = useRefresh();
  const isNew = !term;
  const [problem, setProblem] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TermValues>({
    resolver: zodResolver(termSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      season: term?.season ?? "",
      year: term ? String(term.year) : "",
      startsOn: term?.startsOn ?? "",
      endsOn: term?.endsOn ?? "",
      registrationOpensOn: term?.registrationOpensOn ?? "",
      registrationClosesOn: term?.registrationClosesOn ?? "",
    },
  });

  const submit = handleSubmit(async (values) => {
    setNote(null);
    setProblem(null);
    const result = await saveTermAction(values, term?.id ?? null);
    if (!result.ok) {
      if (result.field && result.field in ids) setError(result.field as keyof TermValues, { message: result.message });
      else setProblem(result.message);
      return;
    }
    setNote({ key: String(result.id), message: "Term saved. Registration and every student's plan now use these dates." });
    refresh(isNew ? String(result.id) : undefined);
  });

  async function remove() {
    if (!term) return;
    setDeleting(true);
    const result = await deleteTermAction(term.id);
    setDeleting(false);
    setConfirming(false);
    if (!result.ok) return setProblem(result.message);
    refresh(null);
  }

  const summary = (Object.keys(ids) as (keyof typeof ids)[])
    .filter((k) => errors[k]?.message)
    .map((k) => ({ id: ids[k], message: errors[k]!.message! }));

  const date = (name: keyof typeof ids, label: string) => (
    <Field>
      <Label htmlFor={ids[name]}>{label}</Label>
      <input
        id={ids[name]}
        type="date"
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `${ids[name]}-err` : undefined}
        className={inputClass}
        {...register(name, { onChange: () => setNote(null) })}
      />
      <FieldError id={`${ids[name]}-err`}>{errors[name]?.message}</FieldError>
    </Field>
  );

  return (
    <Card as="aside" aria-labelledby="tm-h" className="col-span-4 flex flex-col gap-[18px] p-6 narrow:col-span-1 narrow:p-5">
      <div className="flex items-center justify-between">
        <h2 id="tm-h" className="m-0 text-[17px] font-semibold">
          {isNew ? "Add a term" : `Edit ${term.name}`}
        </h2>
        <Button variant="icon" size="icon" aria-label="Close editor" onClick={onClose}>
          <CloseIcon size={16} />
        </Button>
      </div>

      <form noValidate aria-label={isNew ? "Add a term" : `Edit ${term.name}`} onSubmit={submit} className="flex flex-col gap-4">
        <ErrorSummary items={summary} />
        {problem && <Problem>{problem}</Problem>}
        <div className="grid grid-cols-2 gap-3">
          <Field>
            <Label id={`${ids.season}-label`} htmlFor={ids.season}>
              Season
            </Label>
            <Controller
              control={control}
              name="season"
              render={({ field }) => (
                <SelectField
                  id={ids.season}
                  labelId={`${ids.season}-label`}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  triggerRef={field.ref}
                  placeholder="Season"
                  options={SEASONS}
                  error={errors.season?.message}
                />
              )}
            />
          </Field>
          <Field>
            <Label htmlFor={ids.year}>Year</Label>
            <input
              id={ids.year}
              type="text"
              inputMode="numeric"
              maxLength={4}
              aria-invalid={errors.year ? true : undefined}
              aria-describedby={errors.year ? `${ids.year}-err` : undefined}
              className={cn(inputClass, "tabular-nums")}
              {...register("year")}
            />
            <FieldError id={`${ids.year}-err`}>{errors.year?.message}</FieldError>
          </Field>
        </div>
        <fieldset className="m-0 grid grid-cols-2 gap-3 border-0 p-0">
          <legend className="mb-2.5 p-0 text-[14px] font-semibold">Classes</legend>
          {date("startsOn", "Begin")}
          {date("endsOn", "End")}
        </fieldset>
        <fieldset className="m-0 grid grid-cols-2 gap-3 border-0 p-0">
          <legend className="mb-2.5 p-0 text-[14px] font-semibold">Registration</legend>
          {date("registrationOpensOn", "Opens")}
          {date("registrationClosesOn", "Closes")}
        </fieldset>

        <div className="mt-0.5 flex gap-2.5">
          <Button type="submit" className="flex-auto" disabled={isSubmitting} aria-busy={isSubmitting || undefined}>
            {isSubmitting ? (
              <>
                Saving
                <PendingDots />
              </>
            ) : isNew ? (
              "Add term"
            ) : (
              "Save changes"
            )}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
        <p role="status" className="m-0 text-[13px] text-ink-2 empty:hidden">
          {note}
        </p>
      </form>

      {term && (
        <DeleteBlock
          what={term.name}
          consequence={term.sections ? `Its ${term.sections} section${term.sections === 1 ? "" : "s"} go too.` : "It has no sections."}
          confirming={confirming}
          busy={deleting}
          onAsk={() => setConfirming(true)}
          onCancel={() => setConfirming(false)}
          onConfirm={remove}
        />
      )}
    </Card>
  );
}

/** A refusal from the database that isn't about one field. */
export function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="m-0 flex items-start gap-2 rounded-[14px] border-[1.5px] border-danger-line bg-danger-fill px-4 py-3 text-[14px] leading-[1.5] text-danger-ink">
      <AlertIcon size={18} className="mt-0.5 shrink-0" />
      {children}
    </p>
  );
}

/** Delete, then a second step that says what goes with it. */
export function DeleteBlock({
  what,
  consequence,
  confirming,
  busy,
  onAsk,
  onCancel,
  onConfirm,
}: {
  what: string;
  consequence: string;
  confirming: boolean;
  busy: boolean;
  onAsk: () => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!confirming) {
    return (
      <div className="border-t border-hairline pt-4">
        <Button variant="ghost" size="sm" className="text-danger-ink shadow-[inset_0_0_0_1.5px_var(--danger-line)]" onClick={onAsk}>
          Delete {what}
        </Button>
      </div>
    );
  }
  return (
    <div role="group" aria-label={`Delete ${what}`} className="flex flex-col gap-3 rounded-[14px] border-[1.5px] border-danger-line bg-danger-fill p-4">
      <p className="m-0 text-[14px] leading-[1.5] text-danger-ink">
        Delete {what}? {consequence} This can&apos;t be undone.
      </p>
      <div className="flex gap-2">
        <Button size="sm" className="bg-danger hover-fine:bg-danger-ink" disabled={busy} aria-busy={busy || undefined} onClick={onConfirm}>
          {busy ? (
            <>
              Deleting
              <PendingDots />
            </>
          ) : (
            `Delete ${what}`
          )}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          Keep it
        </Button>
      </div>
    </div>
  );
}
