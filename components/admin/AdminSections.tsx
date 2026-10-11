"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { deleteSectionAction, saveSectionAction } from "@/app/actions";
import { ErrorSummary } from "@/components/app/form";
import { CloseIcon, PencilIcon, PlusIcon } from "@/components/app/icons";
import { Loaded } from "@/components/app/LoadStatus";
import { SelectField } from "@/components/app/SelectField";
import { Card, Code, Field, FieldError, Hint, inputClass, Label, PendingDots } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { sectionSchema, type SectionValues } from "@/lib/schemas";
import type { AdminSection, AdminTerm, SectionMeeting } from "@/lib/types";
import { setParam } from "@/lib/url";
import { cn, formatCode } from "@/lib/utils";
import { DeleteBlock, Problem, useRefresh, useSavedNote } from "./AdminTerms";
import { formatRange } from "./dates";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_OPTIONS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((label, i) => ({ value: String(i + 1), label }));

/** "Mon and Wed 08:30 to 10:00, Room 201" per distinct time and room. */
function describeMeetings(meetings: SectionMeeting[]) {
  if (!meetings.length) return null;
  const groups = new Map<string, number[]>();
  for (const m of meetings) {
    const key = `${m.startsAt} to ${m.endsAt}${m.room ? `, ${m.room}` : ""}`;
    groups.set(key, [...(groups.get(key) ?? []), m.weekday]);
  }
  return [...groups].map(([when, days]) => `${days.map((d) => DAYS[d - 1]).join(" and ")} ${when}`);
}

export function AddSectionButton() {
  return (
    <Button onClick={() => setParam("edit", "new")}>
      <PlusIcon size={18} />
      Add section
    </Button>
  );
}

export function AdminSections({
  term,
  terms,
  sections,
  modules,
}: {
  term: AdminTerm;
  terms: AdminTerm[];
  sections: AdminSection[];
  modules: { code: string; title: string }[];
}) {
  const router = useRouter();
  const editing = useSearchParams().get("edit");
  const section = editing && editing !== "new" ? (sections.find((x) => String(x.id) === editing) ?? null) : null;
  const open = editing === "new" || !!section;
  const saved = useSavedNote(editing);

  return (
    <div className="grid grid-cols-12 items-start gap-5 narrow:grid-cols-1 narrow:gap-4">
      <Loaded id="admin" />
      <Card aria-label={`Sections in ${term.name}`} className="col-span-8 overflow-hidden narrow:col-span-1">
        <div className="flex flex-wrap items-center gap-3 p-4">
          <span id="sc-term-label" className="text-[14px] font-semibold">
            Term
          </span>
          <div className="w-[220px] narrow:w-full">
            <SelectField
              id="sc-term"
              labelId="sc-term-label"
              size="sm"
              value={String(term.id)}
              // A new term means new rows from the server, so this navigates rather than only rewriting the URL.
              onChange={(v) => v !== String(term.id) && router.push(`/admin/sections?term=${v}`, { scroll: false })}
              placeholder="Term"
              options={terms.map((t) => ({ value: String(t.id), label: t.name }))}
            />
          </div>
          <Hint className="ml-auto narrow:ml-0">Registration {formatRange(term.registrationOpensOn, term.registrationClosesOn)}</Hint>
        </div>
        <Table className="min-w-[700px]">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Module</TableHead>
              <TableHead scope="col">Section</TableHead>
              <TableHead scope="col">Weekly classes</TableHead>
              <TableHead scope="col">Instructor</TableHead>
              <TableHead scope="col">Seats</TableHead>
              <TableHead scope="col">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sections.map((x) => {
              const isEditing = String(x.id) === editing;
              const when = describeMeetings(x.meetings);
              const name = `${formatCode(x.module)} section ${x.code}`;
              return (
                <TableRow key={x.id} data-state={isEditing ? "selected" : undefined}>
                  <TableCell>
                    <span className="flex flex-col gap-0.5">
                      <Code>{x.module}</Code>
                      <span className="text-[13px] text-ink-2">{x.title}</span>
                    </span>
                  </TableCell>
                  <TableCell className="mono font-semibold">{x.code}</TableCell>
                  <TableCell>{when ? when.map((w) => <span key={w} className="block">{w}</span>) : <Hint>Times to be confirmed</Hint>}</TableCell>
                  <TableCell>{x.instructor || <Hint>Not set</Hint>}</TableCell>
                  <TableCell className="tabular-nums">
                    {x.enrolled} of {x.capacity}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="icon"
                      size="icon"
                      aria-label={isEditing ? `Editing ${name}` : `Edit ${name}`}
                      aria-pressed={isEditing}
                      className={cn(isEditing && "text-accent")}
                      onClick={() => setParam("edit", String(x.id))}
                    >
                      <PencilIcon size={16} />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {sections.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-hint">
                  No sections in {term.name} yet. Students can&apos;t register until there are some.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <div className="border-t border-edge px-4 py-3.5">
          <Hint>
            {sections.length} section{sections.length === 1 ? "" : "s"} in {term.name}
          </Hint>
        </div>
      </Card>

      {open ? (
        <SectionPanel
          key={editing}
          term={term}
          section={section}
          modules={modules}
          note={saved.note}
          setNote={saved.setNote}
          onClose={() => setParam("edit", null)}
        />
      ) : (
        <Card as="aside" aria-label="Edit a section" className="col-span-4 flex flex-col gap-2 p-6 narrow:col-span-1 narrow:p-5">
          <h2 className="m-0 text-[17px] font-semibold">Edit a section</h2>
          <p className="m-0 text-[14px] leading-[1.5] text-ink-2">
            Choose the pencil on a row to change its seats, instructor or classes, or add a section to {term.name}.
          </p>
        </Card>
      )}
    </div>
  );
}

const ids = { module: "sc-module", code: "sc-code", capacity: "sc-cap", instructor: "sc-inst", meetings: "sc-meet" } as const;

function SectionPanel({
  term,
  section,
  modules,
  note,
  setNote,
  onClose,
}: {
  term: AdminTerm;
  section: AdminSection | null;
  modules: { code: string; title: string }[];
  note: string | null;
  setNote: ReturnType<typeof useSavedNote>["setNote"];
  onClose: () => void;
}) {
  const refresh = useRefresh();
  const isNew = !section;
  const [problem, setProblem] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<SectionValues>({
    resolver: zodResolver(sectionSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      termId: String(term.id),
      module: section?.module ?? "",
      code: section?.code ?? "",
      capacity: String(section?.capacity ?? 40),
      instructor: section?.instructor ?? "",
      meetings: section?.meetings.map((m) => ({ ...m, weekday: String(m.weekday) })) ?? [],
    },
  });
  const meetings = useFieldArray({ control, name: "meetings" });
  const name = section ? `${formatCode(section.module)} section ${section.code}` : "";

  const submit = handleSubmit(async (values) => {
    setNote(null);
    setProblem(null);
    const result = await saveSectionAction(values, section?.id ?? null);
    if (!result.ok) {
      if (result.field === "meetings") setError("meetings", { message: result.message });
      else if (result.field && result.field in ids) setError(result.field as keyof SectionValues, { message: result.message });
      else setProblem(result.message);
      return;
    }
    setNote({ key: String(result.id), message: `Section saved. Students registering for ${term.name} can choose it.` });
    refresh(isNew ? String(result.id) : undefined);
  });

  async function remove() {
    if (!section) return;
    setDeleting(true);
    const result = await deleteSectionAction(section.id);
    setDeleting(false);
    setConfirming(false);
    if (!result.ok) return setProblem(result.message);
    onClose();
    refresh();
  }

  // Row-level messages (a missing day or time) and the database's refusal about classes share one line.
  const meetingRows = (errors.meetings ?? []) as { weekday?: { message?: string }; startsAt?: { message?: string }; endsAt?: { message?: string } }[];
  const meetingError =
    errors.meetings?.message ??
    meetingRows.map((r) => r?.weekday?.message ?? r?.startsAt?.message ?? r?.endsAt?.message).find(Boolean);

  const summary = [
    ...(["module", "code", "capacity"] as const).filter((k) => errors[k]?.message).map((k) => ({ id: ids[k], message: errors[k]!.message! })),
    ...(meetingError ? [{ id: ids.meetings, message: meetingError }] : []),
  ];

  return (
    <Card as="aside" aria-labelledby="sc-h" className="col-span-4 flex flex-col gap-[18px] p-6 narrow:col-span-1 narrow:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="sc-h" className="m-0 text-[17px] font-semibold">
          {isNew ? `Add a section to ${term.name}` : `Edit ${name}`}
        </h2>
        <Button variant="icon" size="icon" aria-label="Close editor" onClick={onClose}>
          <CloseIcon size={16} />
        </Button>
      </div>

      <form noValidate aria-label={isNew ? "Add a section" : `Edit ${name}`} onSubmit={submit} className="flex flex-col gap-4">
        <ErrorSummary items={summary} />
        {problem && <Problem>{problem}</Problem>}
        <Field>
          <Label id={`${ids.module}-label`} htmlFor={ids.module}>
            Module
          </Label>
          <Controller
            control={control}
            name="module"
            render={({ field }) => (
              <SelectField
                id={ids.module}
                labelId={`${ids.module}-label`}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                triggerRef={field.ref}
                placeholder="Choose a module"
                options={modules.map((m) => ({ value: m.code, label: `${formatCode(m.code)}  ${m.title}` }))}
                error={errors.module?.message}
              />
            )}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field>
            <Label htmlFor={ids.code}>Section</Label>
            <input
              id={ids.code}
              autoComplete="off"
              maxLength={3}
              aria-invalid={errors.code ? true : undefined}
              aria-describedby={errors.code ? `${ids.code}-err` : undefined}
              className={cn(inputClass, "mono uppercase")}
              {...register("code")}
            />
            <FieldError id={`${ids.code}-err`}>{errors.code?.message}</FieldError>
          </Field>
          <Field>
            <Label htmlFor={ids.capacity}>Seats</Label>
            <input
              id={ids.capacity}
              type="number"
              inputMode="numeric"
              min={1}
              aria-invalid={errors.capacity ? true : undefined}
              aria-describedby={errors.capacity ? `${ids.capacity}-err` : undefined}
              className={inputClass}
              {...register("capacity")}
            />
            <FieldError id={`${ids.capacity}-err`}>{errors.capacity?.message}</FieldError>
          </Field>
        </div>
        <Field>
          <Label htmlFor={ids.instructor}>
            Instructor <span className="font-normal text-hint">(optional)</span>
          </Label>
          <input id={ids.instructor} autoComplete="off" className={inputClass} {...register("instructor")} />
        </Field>

        <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0" aria-describedby={meetingError ? `${ids.meetings}-err` : undefined}>
          <legend id={ids.meetings} tabIndex={-1} className="mb-1 p-0 text-[14px] font-semibold outline-none">
            Weekly classes
          </legend>
          {meetings.fields.length === 0 && <Hint>None yet. Students see &ldquo;times to be confirmed&rdquo;.</Hint>}
          {meetings.fields.map((f, i) => (
            <div key={f.id} className="flex flex-col gap-2 rounded-[14px] border border-edge p-3">
              <div className="flex items-center gap-2">
                <span id={`sc-day-${i}-label`} className="sr-only">
                  Day of class {i + 1}
                </span>
                <div className="min-w-0 flex-auto">
                  <Controller
                    control={control}
                    name={`meetings.${i}.weekday`}
                    render={({ field }) => (
                      <SelectField
                        id={`sc-day-${i}`}
                        labelId={`sc-day-${i}-label`}
                        size="sm"
                        value={field.value}
                        onChange={(v) => {
                          clearErrors("meetings");
                          field.onChange(v);
                        }}
                        onBlur={field.onBlur}
                        triggerRef={field.ref}
                        placeholder="Day"
                        options={DAY_OPTIONS}
                      />
                    )}
                  />
                </div>
                <Button variant="icon" size="icon-sm" aria-label={`Remove class ${i + 1}`} onClick={() => meetings.remove(i)}>
                  <CloseIcon size={14} />
                </Button>
              </div>
              <div className="grid grid-cols-[1fr_1fr_1.2fr] gap-2">
                <label className="flex flex-col gap-1 text-[12px] font-semibold text-ink-2">
                  Starts
                  <input type="time" className={cn(inputClass, "h-10 px-2.5 text-[14px]")} {...register(`meetings.${i}.startsAt`, { onChange: () => clearErrors("meetings") })} />
                </label>
                <label className="flex flex-col gap-1 text-[12px] font-semibold text-ink-2">
                  Ends
                  <input type="time" className={cn(inputClass, "h-10 px-2.5 text-[14px]")} {...register(`meetings.${i}.endsAt`, { onChange: () => clearErrors("meetings") })} />
                </label>
                <label className="flex flex-col gap-1 text-[12px] font-semibold text-ink-2">
                  Room
                  <input autoComplete="off" className={cn(inputClass, "h-10 px-2.5 text-[14px]")} {...register(`meetings.${i}.room`)} />
                </label>
              </div>
            </div>
          ))}
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => meetings.append({ weekday: "", startsAt: "", endsAt: "", room: "" })}
          >
            <PlusIcon size={16} />
            Add a class
          </Button>
          <FieldError id={`${ids.meetings}-err`}>{meetingError}</FieldError>
        </fieldset>

        <div className="mt-0.5 flex gap-2.5">
          <Button type="submit" className="flex-auto" disabled={isSubmitting} aria-busy={isSubmitting || undefined}>
            {isSubmitting ? (
              <>
                Saving
                <PendingDots />
              </>
            ) : isNew ? (
              "Add section"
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

      {section && (
        <DeleteBlock
          what={name}
          consequence={section.enrolled ? `${section.enrolled} student${section.enrolled === 1 ? " holds" : "s hold"} a seat in it.` : "Nobody has registered for it."}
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
