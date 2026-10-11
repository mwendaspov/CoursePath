"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState, type CSSProperties } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import { confirmRegistrationAction } from "@/app/actions";
import { ErrorSummary, shake } from "@/components/app/form";
import { AlertIcon, CheckIcon, CloseIcon, LockIcon, PlusIcon, SearchIcon } from "@/components/app/icons";
import { Loaded } from "@/components/app/LoadStatus";
import { SelectField } from "@/components/app/SelectField";
import { Card, CardTitle, Code, Field, Hint, inputClass, Label, PendingDots } from "@/components/app/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ToggleGroup } from "@/components/ui/toggle-group";
import type { Category, DraftItem, RegistrationWindow, Section, StudentModule, Term } from "@/lib/types";
import { cn, formatCode } from "@/lib/utils";

type Filter = "all" | "ready" | "locked";

const CATEGORY: Record<Category, string> = {
  major: "Software engineering major",
  maths: "Mathematics",
  university_core: "University core",
  gen_ed_electives: "General education elective",
  foreign_language: "Foreign language",
  swe_electives: "Software engineering elective",
};

const ROW_GRID = "grid grid-cols-[minmax(0,1fr)_80px_132px_116px] items-center gap-4 narrow:grid-cols-[auto_auto_minmax(0,1fr)] narrow:gap-x-3 narrow:gap-y-2.5";

export function RegisterView({
  modules,
  sections,
  draft,
  registration,
  plan,
  add,
}: {
  modules: StudentModule[];
  sections: Record<string, Section[]>;
  draft: DraftItem[];
  registration: RegistrationWindow;
  plan: Term[];
  add: string | null;
}) {
  const byCode = useMemo(() => new Map(modules.map((m) => [m.code, m])), [modules]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [blocked, setBlocked] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      z.object({
        items: z
          .array(z.object({ code: z.string(), section: z.string() }))
          .superRefine((items, ctx) => {
            items.forEach((item, i) => {
              if (!item.section) ctx.addIssue({ code: "custom", path: [i, "section"], message: `Choose a section for ${item.code}.` });
            });
            const credits = items.reduce((s, it) => s + (byCode.get(it.code)?.credits ?? 0), 0);
            if (credits > registration.maxCredits) {
              ctx.addIssue({ code: "custom", path: [], message: `That's ${credits} credits. The limit is ${registration.maxCredits} a semester.` });
            }
          }),
      }),
    [byCode, registration.maxCredits],
  );

  const initial = useMemo(() => {
    const items = draft.filter((d) => byCode.get(d.code)?.state === "ready");
    if (add && byCode.get(add)?.state === "ready" && !items.some((d) => d.code === add)) items.push({ code: add, section: "" });
    return items;
  }, [draft, add, byCode]);

  const { control, handleSubmit, formState, setError } = useForm<{ items: DraftItem[] }>({
    resolver: zodResolver(schema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { items: initial },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "items", keyName: "key" });
  const selected = new Set(fields.map((f) => f.code));
  const credits = fields.reduce((s, f) => s + (byCode.get(f.code)?.credits ?? 0), 0);

  const rows = modules
    .filter((m) => m.state === "ready" || m.state === "locked")
    .filter((m) => filter === "all" || m.state === filter)
    .filter((m) => {
      const q = query.trim().toLowerCase();
      return !q || m.code.toLowerCase().includes(q.replace(/\s+/g, "")) || m.title.toLowerCase().includes(q);
    })
    .sort((a, b) => Number(a.state === "locked") - Number(b.state === "locked") || a.code.localeCompare(b.code));

  const toggle = (m: StudentModule) => {
    setSaved(null);
    if (m.state !== "ready") return setBlocked(m.code);
    const i = fields.findIndex((f) => f.code === m.code);
    if (i >= 0) remove(i);
    else append({ code: m.code, section: "" }, { shouldFocus: false });
  };

  const termOf = (code: string) => plan.find((t) => t.codes.includes(code))?.name;

  const itemErrors = formState.errors.items;
  const summary = [
    ...fields.flatMap((f, i) => {
      const msg = Array.isArray(itemErrors) ? itemErrors[i]?.section?.message : undefined;
      return msg ? [{ id: `sec-${f.code}`, message: msg }] : [];
    }),
    ...(itemErrors?.root?.message ? [{ id: "sel-h", message: itemErrors.root.message }] : []),
    ...(itemErrors?.message ? [{ id: "sel-h", message: itemErrors.message }] : []),
  ];

  const submit = handleSubmit(
    async ({ items }) => {
      const result = await confirmRegistrationAction(items);
      if (result.ok) {
        setSaved(`You're registered for ${joinAnd(items.map((i) => formatCode(i.code)))} in ${registration.term}.`);
        return;
      }
      result.errors.forEach((e) => {
        const i = items.findIndex((it) => it.code === e.code);
        if (i >= 0) setError(`items.${i}.section`, { type: "server", message: e.message });
        else setError("items", { type: "server", message: e.message });
      });
    },
    (errs) => {
      const items = errs.items;
      shake(fields.map((f, i) => (Array.isArray(items) && items[i] ? `sec-${f.code}` : "")).filter(Boolean));
    },
  );

  return (
    <div className="swap grid grid-cols-12 items-start gap-5 narrow:grid-cols-1 narrow:gap-4">
      <Loaded id="register" />

      <Card aria-labelledby="ls-h" style={{ "--i": 0 } as CSSProperties} className="col-span-8 flex flex-col p-6 narrow:col-span-1 narrow:p-5">
        <h2 id="ls-h" className="sr-only">
          Available modules
        </h2>
        <div className="flex flex-wrap items-end gap-3 pb-3.5">
          <Field className="min-w-0 flex-[1_1_300px]">
            <Label htmlFor="rg-q">Find a module</Label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 flex -translate-y-1/2 text-hint">
                <SearchIcon size={18} />
              </span>
              <input
                id="rg-q"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Code or title, e.g. SWE 3030"
                className={cn(inputClass, "pl-[42px]")}
              />
            </div>
          </Field>
          <ToggleGroup
            aria-label="Filter modules"
            itemWidth={124}
            value={filter}
            onValueChange={setFilter}
            className="narrow:w-full"
            options={[
              { value: "all", label: "All" },
              { value: "ready", label: "Ready to take", short: "Ready" },
              { value: "locked", label: "Locked" },
            ]}
          />
        </div>

        <ul className="m-0 list-none p-0">
          {rows.map((m) => {
            const isBlocked = blocked === m.code && m.state === "locked";
            const missing = m.prerequisites.map((p) => byCode.get(p)).filter((p): p is StudentModule => !!p && p.state !== "completed");
            const meta = isBlocked || m.state === "ready" ? `${CATEGORY[m.category]}, Year ${m.year}` : (m.needs ?? needsText(missing));
            return (
              <li
                key={m.code}
                className={cn(
                  ROW_GRID,
                  "-mx-3 rounded-[12px] px-3 py-4 [transition:background-color_160ms_ease]",
                  isBlocked
                    ? "my-1 bg-danger-fill shadow-[inset_0_0_0_1.5px_var(--danger-line)]"
                    : "border-t border-hairline hover-fine:bg-[#F8F8F6]",
                )}
              >
                <div className="flex min-w-0 flex-col gap-[3px] narrow:col-span-3">
                  <span className="flex flex-wrap items-baseline gap-x-2.5">
                    <Code>{m.code}</Code>
                    <span className="text-[15px] font-semibold">{m.title}</span>
                  </span>
                  <Hint>{meta}</Hint>
                </div>
                <span className="text-[14px] text-ink-2">{m.credits} credits</span>
                {m.state === "ready" ? (
                  <Badge variant="ready">Ready to take</Badge>
                ) : (
                  <Badge variant="locked">
                    <LockIcon size={12} />
                    Locked
                  </Badge>
                )}
                <span className="justify-self-end">
                  {m.state === "ready" ? (
                    selected.has(m.code) ? (
                      <Button variant="ghost" size="sm" aria-pressed="true" aria-label={`${formatCode(m.code)} added. Remove it`} onClick={() => toggle(m)}>
                        <CheckIcon size={16} />
                        Added
                      </Button>
                    ) : (
                      <Button size="sm" aria-pressed="false" aria-label={`Add ${formatCode(m.code)}`} onClick={() => toggle(m)}>
                        <PlusIcon size={16} />
                        Add
                      </Button>
                    )
                  ) : (
                    <Button size="sm" aria-disabled="true" aria-label={`Add ${formatCode(m.code)} (locked)`} onClick={() => toggle(m)}>
                      Add
                    </Button>
                  )}
                </span>
                {isBlocked && (
                  <p role="alert" className="col-span-full m-0 flex items-start gap-1.5 text-[13px] leading-[1.45] text-danger-ink">
                    <AlertIcon size={16} className="mt-px shrink-0" />
                    <span>
                      {m.needs ?? `${formatCode(m.code)} needs ${joinAnd(missing.map((x) => formatCode(x.code)))} first.`}
                      {missing.length > 0 && ` ${blockedNextStep(m, missing, selected, termOf)}`}
                    </span>
                  </p>
                )}
              </li>
            );
          })}
          {rows.length === 0 && (
            <li className="border-t border-hairline py-8 text-center text-[14px] text-hint">
              {query ? `No modules match “${query.trim()}”.` : "No modules in this view."}
            </li>
          )}
        </ul>
      </Card>

      <Card as="aside" aria-labelledby="sel-h" style={{ "--i": 1 } as CSSProperties} className="col-span-4 flex flex-col gap-1 p-6 narrow:col-span-1 narrow:p-5">
        <div className="flex items-baseline justify-between gap-3 pb-3.5">
          <CardTitle id="sel-h" tabIndex={-1} className="outline-none">
            Your selection
          </CardTitle>
          <span className="text-[14px] text-ink-2">
            <span className="mono font-semibold text-ink tabular-nums">{credits}</span> of {registration.maxCredits} credits
          </span>
        </div>

        {fields.length ? (
          <form noValidate aria-label="Confirm registration" onSubmit={submit} className="flex flex-col">
            <ErrorSummary items={summary} className="mb-4" />
            {fields.map((f, i) => {
              const m = byCode.get(f.code)!;
              const id = `sec-${f.code}`;
              const error = Array.isArray(itemErrors) ? itemErrors[i]?.section?.message : undefined;
              return (
                <div key={f.key} className="flex flex-col gap-3 border-t border-hairline py-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex flex-col gap-0.5">
                      <Code>{f.code}</Code>
                      <span className="text-[14px] text-ink-2">{m.title}</span>
                    </span>
                    <Button
                      variant="icon"
                      size="icon"
                      aria-label={`Remove ${formatCode(f.code)}`}
                      className="-mt-1.5 -mr-2"
                      onClick={() => {
                        setSaved(null);
                        remove(i);
                      }}
                    >
                      <CloseIcon size={16} />
                    </Button>
                  </div>
                  <Field>
                    <Label id={`${id}-label`} htmlFor={id}>
                      Section
                    </Label>
                    <Controller
                      control={control}
                      name={`items.${i}.section`}
                      render={({ field }) => (
                        <SelectField
                          id={id}
                          labelId={`${id}-label`}
                          value={field.value}
                          onChange={(v) => {
                            setSaved(null);
                            field.onChange(v);
                          }}
                          onBlur={field.onBlur}
                          triggerRef={field.ref}
                          placeholder="Choose a section"
                          options={(sections[f.code] ?? []).map((s) => ({ value: s.id, label: s.label }))}
                          error={error}
                        />
                      )}
                    />
                  </Field>
                </div>
              );
            })}
            <div className="flex flex-col gap-2.5 border-t border-hairline pt-[18px]">
              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={formState.isSubmitting || !registration.open}
                aria-busy={formState.isSubmitting || undefined}
              >
                {formState.isSubmitting ? (
                  <>
                    Confirming
                    <PendingDots />
                  </>
                ) : (
                  "Confirm registration"
                )}
              </Button>
              <p role="status" className={cn("m-0 text-center text-[13px] leading-[1.45]", saved ? "font-semibold text-ink" : "text-hint")}>
                {saved ??
                  (registration.open
                    ? "You can change this until registration closes."
                    : `Registration for ${registration.term} isn't open yet${registration.opens ? `. It opens ${registration.opens}` : ""}.`)}
              </p>
            </div>
          </form>
        ) : (
          <>
            <div className="flex flex-col items-start gap-3 border-t border-hairline pt-6 pb-5">
              <svg width="96" height="40" viewBox="0 0 96 40" aria-hidden="true">
                <path d="M12 28 H48 L60 14 H84" fill="none" stroke="#C2C7CE" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 9" />
                <circle cx="12" cy="28" r="7" fill="#15171C" />
                <circle cx="84" cy="14" r="8" fill="#FFFFFF" stroke="#2440D6" strokeWidth="4" />
              </svg>
              <p className="m-0 text-[16px] font-semibold">Nothing selected yet</p>
              <p className="m-0 text-[14px] leading-[1.5] text-ink-2">
                Add modules from the list. Each one is checked against your passed modules before it lands here, so anything you see
                is ready to register.
              </p>
            </div>
            <div className="border-t border-hairline pt-[18px]">
              <Button size="lg" disabled className="w-full">
                Confirm registration
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

function needsText(missing: StudentModule[]) {
  if (missing.length === 1 && missing[0].state === "enrolled") return `Needs ${formatCode(missing[0].code)}, which you're taking now`;
  return `Needs ${joinAnd(missing.map((m) => formatCode(m.code)))}`;
}

/** The plain next step after a blocked attempt. */
function blockedNextStep(m: StudentModule, missing: StudentModule[], selected: Set<string>, termOf: (c: string) => string | undefined) {
  const when = termOf(m.code) ? ` in ${termOf(m.code)}` : "";
  const code = formatCode(m.code);
  if (missing.length === 1) {
    const p = missing[0];
    const pc = formatCode(p.code);
    if (p.state === "ready" && selected.has(p.code)) return `You've added ${pc} for this semester, so ${code} opens${when}.`;
    if (p.state === "ready") return `Add ${pc} this semester and ${code} opens${when}.`;
    if (p.state === "enrolled") return `Pass ${pc} this semester and ${code} opens${when}.`;
  }
  const steps = missing.map((p) => {
    const pc = formatCode(p.code);
    return p.state === "ready" ? (selected.has(p.code) ? `pass ${pc}` : `add ${pc}`) : p.state === "enrolled" ? `pass ${pc} this semester` : `finish ${pc}`;
  });
  return `Once you ${joinAnd(steps)}, ${code} opens${when}.`;
}

function joinAnd(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}
