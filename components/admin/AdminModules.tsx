"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { saveModuleAction } from "@/app/actions";
import { ErrorSummary } from "@/components/app/form";
import { AlertIcon, CloseIcon, PencilIcon, PlusIcon, SearchIcon, UploadIcon } from "@/components/app/icons";
import { Loaded } from "@/components/app/LoadStatus";
import { SelectField } from "@/components/app/SelectField";
import { Card, Code, Field, FieldError, Hint, inputClass, Label, PendingDots } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { findLoops } from "@/lib/graph";
import { moduleSchema, type ModuleValues } from "@/lib/schemas";
import type { Module } from "@/lib/types";
import { setParam } from "@/lib/url";
import { cn, formatCode } from "@/lib/utils";

const PAGE_SIZE = 10;
const YEARS = [1, 2, 3, 4].map((y) => ({ value: String(y), label: `Year ${y}` }));

const byYearThenCode = (a: Module, b: Module) => a.year - b.year || a.code.localeCompare(b.code);

/** Header actions: Import CSV and Add module. */
export function AdminActions() {
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function importCsv(f: File) {
    setBusy(true);
    setStatus(null);
    const rows = (await f.text())
      .split(/\r?\n/)
      .map((l) => l.split(",").map((c) => c.trim()))
      .filter((r) => r[0] && r[0].toLowerCase() !== "code");
    let saved = 0;
    const problems: string[] = [];
    for (const [i, [code, title, credits, year, prereqs = ""]] of rows.entries()) {
      const result = await saveModuleAction({
        code: code?.toUpperCase(),
        title,
        credits,
        year,
        prerequisites: prereqs.split(/[\s;|]+/).filter(Boolean),
      });
      if (result.ok) saved++;
      else problems.push(`row ${i + 1} (${code})`);
    }
    setBusy(false);
    setStatus(
      `Imported ${saved} module${saved === 1 ? "" : "s"}.${problems.length ? ` Skipped ${problems.join(", ")}: check the columns and prerequisites.` : ""}`,
    );
    router.refresh();
  }

  return (
    <>
      <p role="status" className="m-0 max-w-[40ch] text-[13px] text-ink-2 empty:hidden">
        {status}
      </p>
      <input
        ref={file}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) importCsv(f);
          e.target.value = "";
        }}
      />
      <Button
        variant="ghost"
        onClick={() => file.current?.click()}
        disabled={busy}
        aria-busy={busy || undefined}
        title="Columns: code, title, credits, year, prerequisites (separated by spaces)"
      >
        <UploadIcon size={18} />
        {busy ? (
          <>
            Importing
            <PendingDots />
          </>
        ) : (
          "Import CSV"
        )}
      </Button>
      <Button onClick={() => setParam("edit", "new")}>
        <PlusIcon size={18} />
        Add module
      </Button>
    </>
  );
}

export function AdminModules({ modules }: { modules: Module[] }) {
  const editing = useSearchParams().get("edit");
  const [catalogue, setCatalogue] = useState(modules);
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("all");
  const [page, setPage] = useState(0);

  // Pick up server changes (e.g. after a CSV import).
  const [source, setSource] = useState(modules);
  if (source !== modules) {
    setSource(modules);
    setCatalogue(modules);
  }

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...catalogue]
      .sort(byYearThenCode)
      .filter((m) => year === "all" || String(m.year) === year)
      .filter((m) => !q || m.code.toLowerCase().includes(q.replace(/\s+/g, "")) || m.title.toLowerCase().includes(q));
  }, [catalogue, query, year]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const shown = rows.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);

  const editModule = editing && editing !== "new" ? catalogue.find((m) => m.code === editing) ?? null : null;
  const open = editing === "new" || !!editModule;

  return (
    <div className="grid grid-cols-12 items-start gap-5 narrow:grid-cols-1 narrow:gap-4">
      <Loaded id="admin" />
      <Card aria-label="Module list" className="col-span-8 overflow-hidden narrow:col-span-1">
        <div className="flex items-center gap-3 p-4 narrow:flex-wrap">
          <div className="relative min-w-0 flex-auto">
            <label htmlFor="ad-q" className="sr-only">
              Search modules
            </label>
            <span className="pointer-events-none absolute top-1/2 left-3.5 flex -translate-y-1/2 text-hint">
              <SearchIcon size={18} />
            </span>
            <input
              id="ad-q"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Search by code or title"
              className={cn(inputClass, "h-[42px] pl-[42px]")}
            />
          </div>
          <div className="w-[170px] narrow:w-full">
            <Select
              value={year}
              onValueChange={(v) => {
                setYear(v);
                setPage(0);
              }}
            >
              <SelectTrigger size="sm" aria-label="Filter by year">
                <SelectValue>{year === "all" ? "All years" : `Year ${year}`}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All years</SelectItem>
                {YEARS.map((y) => (
                  <SelectItem key={y.value} value={y.value}>
                    {y.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Table className="min-w-[640px]">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Code</TableHead>
              <TableHead scope="col">Title</TableHead>
              <TableHead scope="col">Credits</TableHead>
              <TableHead scope="col">Year</TableHead>
              <TableHead scope="col">Prerequisites</TableHead>
              <TableHead scope="col">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((m) => {
              const isEditing = m.code === editing;
              return (
                <TableRow key={m.code} data-state={isEditing ? "selected" : undefined}>
                  <TableCell>
                    <Code>{m.code}</Code>
                  </TableCell>
                  <TableCell>{m.title}</TableCell>
                  <TableCell className="tabular-nums">{m.credits}</TableCell>
                  <TableCell>{m.year}</TableCell>
                  <TableCell>
                    {m.prerequisites.length ? (
                      <span className="flex flex-wrap gap-1.5">
                        {m.prerequisites.map((p) => (
                          <PrereqChip key={p} code={p} />
                        ))}
                      </span>
                    ) : (
                      <Hint>None</Hint>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="icon"
                      size="icon"
                      aria-label={isEditing ? `Editing ${formatCode(m.code)}` : `Edit ${formatCode(m.code)}`}
                      aria-pressed={isEditing}
                      className={cn(isEditing && "text-accent")}
                      onClick={() => setParam("edit", m.code)}
                    >
                      <PencilIcon size={16} />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {shown.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-hint">
                  No modules match. Try another code or year.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <div className="flex items-center justify-between gap-3 border-t border-edge px-4 py-3.5">
          <Hint>
            Showing {shown.length} of {rows.length} modules
          </Hint>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>
              Previous
            </Button>
            <Button variant="ghost" size="sm" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
              Next
            </Button>
          </div>
        </div>
      </Card>

      {open ? (
        <EditPanel
          key={editing}
          module={editModule}
          catalogue={catalogue}
          onClose={() => setParam("edit", null)}
          onSaved={(saved) => {
            setCatalogue((c) => (c.some((m) => m.code === saved.code) ? c.map((m) => (m.code === saved.code ? { ...m, ...saved } : m)) : [...c, saved]));
            // Every page reads the catalogue per request, so no refresh is needed here.
            setParam("edit", saved.code);
          }}
        />
      ) : (
        <Card as="aside" aria-label="Edit a module" className="col-span-4 flex flex-col gap-2 p-6 narrow:col-span-1 narrow:p-5">
          <h2 className="m-0 text-[17px] font-semibold">Edit a module</h2>
          <p className="m-0 text-[14px] leading-[1.5] text-ink-2">
            Choose the pencil on any row to change its title, credits, year or prerequisites. CoursePath checks every prerequisite
            change for loops before it saves.
          </p>
        </Card>
      )}
    </div>
  );
}

function PrereqChip({ code }: { code: string }) {
  return <span className="mono inline-flex h-6 items-center rounded-full bg-chip px-2 text-[12px] font-semibold whitespace-nowrap text-ink">{formatCode(code)}</span>;
}

/* -------------------------------------------------------------- edit panel */

function EditPanel({
  module: m,
  catalogue,
  onClose,
  onSaved,
}: {
  module: Module | null;
  catalogue: Module[];
  onClose: () => void;
  onSaved: (m: Module) => void;
}) {
  const isNew = !m;
  const [saved, setSaved] = useState(false);
  const ids = { code: "ed-code", title: "ed-title", credits: "ed-cr", year: "ed-yr" } as const;
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ModuleValues>({
    resolver: zodResolver(moduleSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      code: m?.code ?? "",
      title: m?.title ?? "",
      credits: m ? String(m.credits) : "",
      year: m ? String(m.year) : "",
      prerequisites: m?.prerequisites ?? [],
    },
  });
  const code = (useWatch({ control, name: "code" }) ?? "").trim().toUpperCase();
  const prerequisites = useWatch({ control, name: "prerequisites" });

  // Loop check runs on every change (Kahn's algorithm in lib/graph.ts).
  const loops = code ? findLoops(catalogue, code, prerequisites) : [];
  const offending = new Set(loops.map((l) => l.prerequisite));
  const loop = loops[0];

  const options = catalogue
    .filter((x) => x.code !== code && !prerequisites.includes(x.code))
    .sort(byYearThenCode)
    .map((x) => ({ value: x.code, label: `${formatCode(x.code)}  ${x.title}` }));

  const setPrereqs = (next: string[]) => {
    setSaved(false);
    setValue("prerequisites", next, { shouldDirty: true });
  };

  const submit = handleSubmit(async (values) => {
    const result = await saveModuleAction({ ...values, code: values.code.toUpperCase() });
    if (!result.ok) return;
    setSaved(true);
    onSaved({
      code: values.code.toUpperCase(),
      title: values.title,
      credits: Number(values.credits),
      year: Number(values.year) as Module["year"],
      prerequisites: values.prerequisites,
      category: m?.category ?? "major",
      offered: m?.offered ?? "Fall and Spring",
    });
  });

  const summary = (Object.keys(ids) as (keyof typeof ids)[])
    .filter((k) => errors[k]?.message)
    .map((k) => ({ id: ids[k], message: errors[k]!.message! }));

  return (
    <Card as="aside" aria-labelledby="ed-h" className="col-span-4 flex flex-col gap-[18px] p-6 narrow:col-span-1 narrow:p-5">
      <div className="flex items-center justify-between">
        <h2 id="ed-h" className="m-0 text-[17px] font-semibold">
          {isNew ? "Add a module" : <>Edit <span className="mono">{formatCode(m.code)}</span></>}
        </h2>
        <Button variant="icon" size="icon" aria-label="Close editor" onClick={onClose}>
          <CloseIcon size={16} />
        </Button>
      </div>

      <form noValidate aria-label={isNew ? "Add a module" : `Edit ${formatCode(m.code)}`} onSubmit={submit} className="flex flex-col gap-4">
        <ErrorSummary items={summary} />
        <Field>
          <Label htmlFor={ids.code}>Module code</Label>
          <input
            id={ids.code}
            readOnly={!isNew}
            autoComplete="off"
            aria-invalid={errors.code ? true : undefined}
            aria-describedby={errors.code ? `${ids.code}-err` : undefined}
            className={cn(inputClass, "mono uppercase")}
            {...register("code")}
          />
          <FieldError id={`${ids.code}-err`}>{errors.code?.message}</FieldError>
        </Field>
        <Field>
          <Label htmlFor={ids.title}>Title</Label>
          <input
            id={ids.title}
            autoComplete="off"
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={errors.title ? `${ids.title}-err` : undefined}
            className={inputClass}
            {...register("title", { onChange: () => setSaved(false) })}
          />
          <FieldError id={`${ids.title}-err`}>{errors.title?.message}</FieldError>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field>
            <Label htmlFor={ids.credits}>Credits</Label>
            <input
              id={ids.credits}
              type="number"
              inputMode="numeric"
              min={1}
              max={6}
              aria-invalid={errors.credits ? true : undefined}
              aria-describedby={errors.credits ? `${ids.credits}-err` : undefined}
              className={inputClass}
              {...register("credits", { onChange: () => setSaved(false) })}
            />
            <FieldError id={`${ids.credits}-err`}>{errors.credits?.message}</FieldError>
          </Field>
          <Field>
            <Label id={`${ids.year}-label`} htmlFor={ids.year}>
              Year
            </Label>
            <Controller
              control={control}
              name="year"
              render={({ field }) => (
                <SelectField
                  id={ids.year}
                  labelId={`${ids.year}-label`}
                  value={field.value}
                  onChange={(v) => {
                    // Radix can re-announce the current value; only a real change clears "saved".
                    if (v === field.value) return;
                    setSaved(false);
                    field.onChange(v);
                  }}
                  onBlur={field.onBlur}
                  triggerRef={field.ref}
                  placeholder="Year"
                  options={YEARS}
                  error={errors.year?.message}
                />
              )}
            />
          </Field>
        </div>

        <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
          <legend className="mb-2.5 p-0 text-[14px] font-semibold">Prerequisites</legend>
          {prerequisites.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {prerequisites.map((p) => {
                const bad = offending.has(p);
                return (
                  <span
                    key={p}
                    className={cn(
                      "mono inline-flex h-[30px] items-center gap-0.5 rounded-full pr-1 pl-2.5 text-[12px] font-semibold",
                      bad ? "bg-[#FDECE8] text-danger-ink shadow-[inset_0_0_0_1.5px_var(--danger)]" : "bg-chip text-ink",
                    )}
                  >
                    {formatCode(p)}
                    <Button
                      variant="icon"
                      size="icon-sm"
                      aria-label={`Remove ${formatCode(p)}${bad ? " (creates a loop)" : ""}`}
                      className={cn(bad && "text-danger-ink")}
                      onClick={() => setPrereqs(prerequisites.filter((x) => x !== p))}
                    >
                      <CloseIcon size={14} />
                    </Button>
                  </span>
                );
              })}
            </div>
          ) : (
            <Hint>None. Students can take it straight away.</Hint>
          )}
          <label id="ed-add-label" htmlFor="ed-add" className="sr-only">
            Add a prerequisite
          </label>
          <SelectField
            id="ed-add"
            labelId="ed-add-label"
            value=""
            onChange={(v) => v && setPrereqs([...prerequisites, v])}
            placeholder="Add a prerequisite"
            options={options}
          />
        </fieldset>

        {loop && <LoopWarning code={code} chain={loop.chain} />}

        <div className="mt-0.5 flex gap-2.5">
          <Button
            type="submit"
            className="flex-auto"
            disabled={!!loop || isSubmitting}
            aria-busy={isSubmitting || undefined}
            aria-describedby={loop ? "loop-msg" : undefined}
          >
            {isSubmitting ? (
              <>
                Saving
                <PendingDots />
              </>
            ) : (
              "Save changes"
            )}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
        <p role="status" className="m-0 text-[13px] text-ink-2 empty:hidden">
          {saved ? "Changes saved. Every student's map now uses them." : ""}
        </p>
      </form>
    </Card>
  );
}

/** "This would create a loop": a small chain diagram and a plain explanation. */
export function LoopWarning({ code, chain, fix }: { code: string; chain: string[]; fix?: string }) {
  const prereq = chain.at(-1)!;
  const middle = chain.slice(1, -1);
  const xs = chain.map((_, i) => (chain.length === 1 ? 160 : 40 + (i * 240) / (chain.length - 1)));
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-[14px] border-[1.5px] border-danger-line bg-danger-fill p-4">
      <p className="m-0 flex items-center gap-2 text-[15px] font-semibold text-danger-ink">
        <AlertIcon size={18} />
        This would create a loop
      </p>
      <svg viewBox="0 0 320 64" width="100%" aria-hidden="true" className="block">
        <g fill="none" strokeWidth="3" strokeLinecap="round">
          {xs.slice(0, -1).map((x, i) => (
            <path key={x} d={`M${x} 24 H${xs[i + 1] - 10}`} stroke="#15171C" />
          ))}
          <path d={`M${xs.at(-1)} 34 C${xs.at(-1)} 60, ${xs[0]} 60, ${xs[0]} 34`} stroke="#C2361C" strokeDasharray="2 7" />
        </g>
        {chain.map((c, i) => {
          const last = i === chain.length - 1;
          return (
            <g key={c}>
              <circle cx={xs[i]} cy="24" r="8" fill="#FFFFFF" stroke={last ? "#C2361C" : "#15171C"} strokeWidth="3" />
              <text x={xs[i]} y="8" textAnchor="middle" fontFamily="var(--font-mono), monospace" fontSize="11" fontWeight="600" fill={last ? "#A82E17" : "#15171C"}>
                {formatCode(c)}
              </text>
            </g>
          );
        })}
      </svg>
      <p id="loop-msg" className="m-0 text-[14px] leading-[1.5] text-danger-ink">
        {formatCode(prereq)} already depends on {formatCode(code)}
        {middle.length ? ` through ${middle.map(formatCode).join(" and ")}` : ""}, so {formatCode(code)} can&apos;t depend on {formatCode(prereq)}.
        {" "}
        {fix ?? `Remove ${formatCode(prereq)} to save.`}
      </p>
    </div>
  );
}
