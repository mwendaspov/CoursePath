"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { deletePrerequisiteAction, savePrerequisiteAction } from "@/app/actions";
import { ErrorSummary } from "@/components/app/form";
import { CloseIcon, PencilIcon, PlusIcon, SearchIcon } from "@/components/app/icons";
import { Loaded } from "@/components/app/LoadStatus";
import { SelectField } from "@/components/app/SelectField";
import { Card, Code, Field, Hint, inputClass, Label, PendingDots } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { prerequisiteSchema, type PrerequisiteValues } from "@/lib/schemas";
import type { AdminPrerequisite } from "@/lib/types";
import { setParam } from "@/lib/url";
import { cn, formatCode } from "@/lib/utils";
import { LoopWarning } from "./AdminModules";
import { DeleteBlock, Problem, useRefresh, useSavedNote } from "./AdminTerms";

/** Radix Select can't hold an empty value, so "any pass" travels as this. */
const ANY = "any";
const keyOf = (l: Pick<AdminPrerequisite, "module" | "needs">) => `${l.module}>${l.needs}`;

export function AddPrerequisiteButton() {
  return (
    <Button onClick={() => setParam("edit", "new")}>
      <PlusIcon size={18} />
      Add prerequisite
    </Button>
  );
}

export function AdminPrerequisites({
  links,
  modules,
  grades,
}: {
  links: AdminPrerequisite[];
  modules: { code: string; title: string }[];
  grades: string[];
}) {
  const editing = useSearchParams().get("edit");
  const [query, setQuery] = useState("");
  const saved = useSavedNote(editing);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const code = q.replace(/\s+/g, "");
    return links.filter(
      (l) =>
        !q ||
        l.module.toLowerCase().includes(code) ||
        l.needs.toLowerCase().includes(code) ||
        l.moduleTitle.toLowerCase().includes(q) ||
        l.needsTitle.toLowerCase().includes(q),
    );
  }, [links, query]);

  const link = editing && editing !== "new" ? (links.find((l) => keyOf(l) === editing) ?? null) : null;
  const open = editing === "new" || !!link;
  const withGrade = links.filter((l) => l.minGrade).length;

  return (
    <div className="grid grid-cols-12 items-start gap-5 narrow:grid-cols-1 narrow:gap-4">
      <Loaded id="admin" />
      <Card aria-label="Prerequisites" className="col-span-8 overflow-hidden narrow:col-span-1">
        <div className="p-4">
          <div className="relative">
            <label htmlFor="pq-q" className="sr-only">
              Search prerequisites
            </label>
            <span className="pointer-events-none absolute top-1/2 left-3.5 flex -translate-y-1/2 text-hint">
              <SearchIcon size={18} />
            </span>
            <input
              id="pq-q"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by code or title"
              className={cn(inputClass, "h-[42px] pl-[42px]")}
            />
          </div>
        </div>
        <Table className="min-w-[640px]">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Module</TableHead>
              <TableHead scope="col">Needs</TableHead>
              <TableHead scope="col">Grade needed</TableHead>
              <TableHead scope="col">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((l) => {
              const isEditing = keyOf(l) === editing;
              const label = `${formatCode(l.module)} needs ${formatCode(l.needs)}`;
              return (
                <TableRow key={keyOf(l)} data-state={isEditing ? "selected" : undefined}>
                  <TableCell>
                    <ModuleCell code={l.module} title={l.moduleTitle} />
                  </TableCell>
                  <TableCell>
                    <ModuleCell code={l.needs} title={l.needsTitle} />
                  </TableCell>
                  <TableCell>{l.minGrade ? <span className="font-semibold">{l.minGrade} or better</span> : <Hint>Any pass</Hint>}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="icon"
                      size="icon"
                      aria-label={isEditing ? `Editing ${label}` : `Edit ${label}`}
                      aria-pressed={isEditing}
                      className={cn(isEditing && "text-accent")}
                      onClick={() => setParam("edit", keyOf(l))}
                    >
                      <PencilIcon size={16} />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-hint">
                  {links.length ? "No prerequisites match. Try another code or title." : "No prerequisites yet."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <div className="border-t border-edge px-4 py-3.5">
          <Hint>
            {links.length} links, {withGrade} with a minimum grade. Every new link is checked for loops before it&apos;s saved.
          </Hint>
        </div>
      </Card>

      {open ? (
        <PrerequisitePanel
          key={editing}
          link={link}
          modules={modules}
          grades={grades}
          note={saved.note}
          setNote={saved.setNote}
          onClose={() => setParam("edit", null)}
        />
      ) : (
        <Card as="aside" aria-label="Edit a prerequisite" className="col-span-4 flex flex-col gap-2 p-6 narrow:col-span-1 narrow:p-5">
          <h2 className="m-0 text-[17px] font-semibold">Edit a prerequisite</h2>
          <p className="m-0 text-[14px] leading-[1.5] text-ink-2">
            Choose the pencil on a row to set the grade it needs, or remove the link. Add a new link with Add prerequisite.
          </p>
        </Card>
      )}
    </div>
  );
}

function ModuleCell({ code, title }: { code: string; title: string }) {
  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      <Code>{code}</Code>
      <span className="text-[13px] leading-[1.4] text-ink-2">{title}</span>
    </span>
  );
}

const ids = { module: "pq-module", needs: "pq-needs", minGrade: "pq-grade" } as const;

function PrerequisitePanel({
  link,
  modules,
  grades,
  note,
  setNote,
  onClose,
}: {
  link: AdminPrerequisite | null;
  modules: { code: string; title: string }[];
  grades: string[];
  note: string | null;
  setNote: (note: { key: string; message: string } | null) => void;
  onClose: () => void;
}) {
  const refresh = useRefresh();
  const isNew = !link;
  const [problem, setProblem] = useState<string | null>(null);
  const [loop, setLoop] = useState<{ code: string; chain: string[] } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PrerequisiteValues>({
    resolver: zodResolver(prerequisiteSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { module: link?.module ?? "", needs: link?.needs ?? "", minGrade: link?.minGrade ?? "" },
  });

  const moduleOptions = modules.map((m) => ({ value: m.code, label: `${formatCode(m.code)}  ${m.title}` }));
  const gradeOptions = [{ value: ANY, label: "Any pass" }, ...grades.map((g) => ({ value: g, label: `${g} or better` }))];
  const chosen = useWatch({ control, name: "module" });

  const submit = handleSubmit(async (values) => {
    setNote(null);
    setProblem(null);
    setLoop(null);
    const result = await savePrerequisiteAction(values, isNew);
    if (!result.ok) {
      const loops = "loops" in result ? result.loops : undefined;
      if (loops?.length) setLoop({ code: values.module, chain: loops[0].chain });
      else if (result.field && result.field in ids) setError(result.field as keyof PrerequisiteValues, { message: result.message });
      else setProblem(result.message);
      return;
    }
    const key = keyOf(values);
    setNote({ key, message: "Saved. Every student's map now uses this rule." });
    refresh(isNew ? key : undefined);
  });

  async function remove() {
    if (!link) return;
    setDeleting(true);
    await deletePrerequisiteAction(link.module, link.needs);
    setDeleting(false);
    refresh(null);
  }

  const summary = (Object.keys(ids) as (keyof typeof ids)[])
    .filter((k) => errors[k]?.message)
    .map((k) => ({ id: ids[k], message: errors[k]!.message! }));
  const title = isNew ? "Add a prerequisite" : `${formatCode(link.module)} needs ${formatCode(link.needs)}`;

  return (
    <Card as="aside" aria-labelledby="pq-h" className="col-span-4 flex flex-col gap-[18px] p-6 narrow:col-span-1 narrow:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="pq-h" className="m-0 text-[17px] font-semibold">
          {title}
        </h2>
        <Button variant="icon" size="icon" aria-label="Close editor" onClick={onClose}>
          <CloseIcon size={16} />
        </Button>
      </div>

      <form noValidate aria-label={title} onSubmit={submit} className="flex flex-col gap-4">
        <ErrorSummary items={summary} />
        {problem && <Problem>{problem}</Problem>}
        {(["module", "needs"] as const).map((name) => (
          <Field key={name}>
            <Label id={`${ids[name]}-label`} htmlFor={ids[name]}>
              {name === "module" ? "Module" : "Needs"}
            </Label>
            <Controller
              control={control}
              name={name}
              render={({ field }) => (
                <SelectField
                  id={ids[name]}
                  labelId={`${ids[name]}-label`}
                  value={field.value}
                  onChange={(v) => {
                    field.onChange(v);
                    setLoop(null);
                  }}
                  onBlur={field.onBlur}
                  triggerRef={field.ref}
                  disabled={!isNew}
                  placeholder={name === "module" ? "Choose the module" : "Choose what it needs"}
                  options={name === "needs" ? moduleOptions.filter((o) => o.value !== chosen) : moduleOptions}
                  error={errors[name]?.message}
                />
              )}
            />
          </Field>
        ))}
        <Field>
          <Label id={`${ids.minGrade}-label`} htmlFor={ids.minGrade}>
            Grade needed
          </Label>
          <Controller
            control={control}
            name="minGrade"
            render={({ field }) => (
              <SelectField
                id={ids.minGrade}
                labelId={`${ids.minGrade}-label`}
                value={field.value || ANY}
                onChange={(v) => {
                  field.onChange(v === ANY ? "" : v);
                  setNote(null);
                }}
                onBlur={field.onBlur}
                triggerRef={field.ref}
                placeholder="Any pass"
                options={gradeOptions}
                error={errors.minGrade?.message}
              />
            )}
          />
          <Hint>Students with a lower pass see the module locked, with the grade they need.</Hint>
        </Field>

        {loop && <LoopWarning code={loop.code} chain={loop.chain} fix="Choose a different module to save." />}

        <div className="mt-0.5 flex gap-2.5">
          <Button type="submit" className="flex-auto" disabled={isSubmitting} aria-busy={isSubmitting || undefined}>
            {isSubmitting ? (
              <>
                Saving
                <PendingDots />
              </>
            ) : isNew ? (
              "Add prerequisite"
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

      {link && (
        <DeleteBlock
          what="this prerequisite"
          consequence={`Students will no longer need ${formatCode(link.needs)} before ${formatCode(link.module)}.`}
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
