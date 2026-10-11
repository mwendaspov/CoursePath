"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { completeProfileAction } from "@/app/actions";
import { ErrorSummary, shake } from "@/components/app/form";
import { AlertIcon } from "@/components/app/icons";
import { SelectField } from "@/components/app/SelectField";
import { Field, FieldError, Hint, inputClass, Label, PendingDots } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { profileSchema, type ProfileValues } from "@/lib/schemas";
import type { OnboardingOptions } from "@/lib/types";
import { cn, formatCode } from "@/lib/utils";

const ids = { studentId: "ob-id", programme: "ob-prog" } as const;
const gradeId = (code: string) => `ob-grade-${code}`;

export function WelcomeForm({ firstName, options }: { firstName: string; options: OnboardingOptions }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [openYears, setOpenYears] = useState<Set<number>>(new Set([1]));
  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    setError,
    formState: { errors },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      studentId: "",
      programme: "",
      completed: [],
      placements: Object.fromEntries(options.placements.map((p) => [p.subject, ""])),
    },
  });
  const programmeCode = useWatch({ control, name: "programme" });
  const completed = useWatch({ control, name: "completed" });
  const placements = useWatch({ control, name: "placements" });
  const programme = options.programmes.find((p) => p.code === programmeCode);
  const modules = programme?.modules ?? [];
  const years = [...new Set(modules.map((m) => m.year))];

  const choose = (code: string) => {
    setValue("programme", code, { shouldValidate: !!errors.programme });
    const next = options.programmes.find((p) => p.code === code)?.modules ?? [];
    setValue("completed", next.map((m) => ({ code: m.code, ticked: false, grade: "" })));
  };
  // "I'm in Year 3" ticks Years 1 and 2. Grades are never filled in for the student.
  const shortcut = (year: number) => {
    getValues("completed").forEach((row, i) => {
      if (modules[i].year < year) setValue(`completed.${i}.ticked`, true);
    });
    setOpenYears(new Set(years.filter((y) => y <= Math.max(1, year - 1))));
  };

  const submit = handleSubmit(
    async (values) => {
      setPending(true);
      setFormError(null);
      const result = await completeProfileAction(values);
      if (result.ok) return router.push(result.redirectTo);
      setPending(false);
      if (result.field === "studentId" || result.field === "programme") setError(result.field, { message: result.message });
      else setFormError(result.message);
    },
    (errs) => {
      const bad = (errs.completed ?? []) as { grade?: unknown }[];
      const badCodes = modules.filter((_, i) => bad[i]?.grade).map((m) => m.code);
      // Open every year that has a missing grade, so the summary links land on visible fields.
      setOpenYears((open) => new Set([...open, ...modules.filter((m) => badCodes.includes(m.code)).map((m) => m.year)]));
      shake([...(["studentId", "programme"] as const).filter((k) => errs[k]).map((k) => ids[k]), ...badCodes.map(gradeId)]);
    },
  );

  const summary = [
    ...(["studentId", "programme"] as const).filter((k) => errors[k]?.message).map((k) => ({ id: ids[k], message: errors[k]!.message! })),
    ...modules.flatMap((m, i) => {
      const message = errors.completed?.[i]?.grade?.message;
      return message ? [{ id: gradeId(m.code), message }] : [];
    }),
  ];
  const ticked = modules.filter((_, i) => completed?.[i]?.ticked);
  const credits = ticked.reduce((n, m) => n + m.credits, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2.5">
        <div aria-hidden="true" className="grid grid-cols-2 gap-2">
          <span className="block h-1.5 overflow-hidden rounded-[5px] bg-track">
            <span className="block h-full w-full bg-ink" />
          </span>
          <span className="block h-1.5 overflow-hidden rounded-[5px] bg-track">
            <span className="block h-full w-1/2 bg-accent" />
          </span>
        </div>
        <span className="text-[14px] text-hint">Step 2 of 2: your programme and what you&apos;ve finished</span>
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="h1 narrow:text-[30px]">Welcome, {firstName}.</h1>
        <p className="m-0 text-[16px] leading-[1.5] text-ink-2">
          Tell us what you&apos;ve already passed, and your map starts from where you are.
        </p>
      </div>

      <ErrorSummary items={summary} />
      {formError && (
        <p role="alert" className="m-0 flex items-start gap-2 rounded-[14px] border-[1.5px] border-danger-line bg-danger-fill px-[18px] py-4 text-[14px] leading-[1.5] text-danger-ink">
          <AlertIcon size={18} className="mt-0.5 shrink-0" />
          {formError}
        </p>
      )}

      <form noValidate aria-label="Finish your profile" onSubmit={submit} className="flex flex-col gap-[22px]">
        <Field>
          <Label htmlFor={ids.studentId}>Student ID</Label>
          <input
            id={ids.studentId}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            readOnly={pending}
            aria-invalid={errors.studentId ? true : undefined}
            aria-describedby={errors.studentId ? `${ids.studentId}-err` : `${ids.studentId}-hint`}
            className={cn(inputClass, "mono max-w-[240px] narrow:max-w-none")}
            {...register("studentId")}
          />
          {!errors.studentId && <Hint id={`${ids.studentId}-hint`}>6 digits, from your student card.</Hint>}
          <FieldError id={`${ids.studentId}-err`}>{errors.studentId?.message}</FieldError>
        </Field>
        <Field>
          <Label id={`${ids.programme}-label`} htmlFor={ids.programme}>
            Programme
          </Label>
          <Controller
            control={control}
            name="programme"
            render={({ field }) => (
              <SelectField
                id={ids.programme}
                labelId={`${ids.programme}-label`}
                value={field.value}
                onChange={(v) => v !== field.value && choose(v)}
                onBlur={field.onBlur}
                triggerRef={field.ref}
                disabled={pending}
                placeholder="Select programme"
                options={options.programmes.map((p) => ({ value: p.code, label: p.name }))}
                error={errors.programme?.message}
              />
            )}
          />
        </Field>

        <fieldset className="m-0 flex flex-col gap-3.5 border-0 p-0" disabled={pending}>
          <legend className="mb-1 p-0 text-[17px] font-semibold">What have you completed?</legend>
          {!programme ? (
            <Hint>Choose your programme to see its modules.</Hint>
          ) : (
            <>
              <p className="m-0 text-[14px] leading-[1.5] text-ink-2">
                Tick each module you&apos;ve passed and choose the grade on your transcript. New to USIU-Africa? Leave them all
                unticked.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[14px] font-semibold">Shortcut: I&apos;m in</span>
                {years.slice(1).map((y) => (
                  <Button key={y} type="button" variant="ghost" size="sm" onClick={() => shortcut(y)}>
                    Year {y}
                  </Button>
                ))}
              </div>
              <Hint>The shortcut ticks every module before that year. Add each grade yourself.</Hint>

              {years.map((year) => {
                const inYear = modules.map((m, i) => ({ m, i })).filter(({ m }) => m.year === year);
                const count = inYear.filter(({ i }) => completed?.[i]?.ticked).length;
                const open = openYears.has(year);
                return (
                  <details
                    key={year}
                    open={open}
                    onToggle={(e) => {
                      const now = (e.currentTarget as HTMLDetailsElement).open;
                      if (now !== open) setOpenYears((s) => (now ? new Set([...s, year]) : new Set([...s].filter((y) => y !== year))));
                    }}
                    className="group rounded-[16px] border border-edge bg-card"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-[16px] px-4 py-3 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
                      Year {year}
                      <span className="flex items-center gap-2.5 text-[13px] font-normal text-hint">
                        {count} of {inYear.length} ticked
                        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="transition-transform group-open:rotate-180">
                          <path d="M3 5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                    </summary>
                    <ul className="m-0 flex list-none flex-col border-t border-hairline p-0">
                      {inYear.map(({ m, i }) => {
                        const on = !!completed?.[i]?.ticked;
                        const error = errors.completed?.[i]?.grade?.message;
                        const box = `ob-mod-${m.code}`;
                        return (
                          <li key={m.code} className="flex flex-col gap-1 border-b border-hairline px-4 py-2.5 last:border-b-0">
                            <div className="flex items-center gap-3">
                              <input
                                id={box}
                                type="checkbox"
                                className="size-[18px] shrink-0 accent-[#2440D6]"
                                {...register(`completed.${i}.ticked`, {
                                  onChange: (e) => !e.target.checked && setValue(`completed.${i}.grade`, "", { shouldValidate: !!error }),
                                })}
                              />
                              <label htmlFor={box} className="flex min-w-0 flex-auto cursor-pointer flex-col">
                                <span className="mono text-[13px] font-semibold">{formatCode(m.code)}</span>
                                <span className="truncate text-[13px] text-ink-2">{m.title}</span>
                              </label>
                              <span id={`${gradeId(m.code)}-label`} className="sr-only">
                                Grade for {formatCode(m.code)}
                              </span>
                              <div className="w-[108px] shrink-0">
                                <Controller
                                  control={control}
                                  name={`completed.${i}.grade`}
                                  render={({ field }) => (
                                    <SelectField
                                      id={gradeId(m.code)}
                                      labelId={`${gradeId(m.code)}-label`}
                                      size="sm"
                                      value={field.value}
                                      onChange={field.onChange}
                                      onBlur={field.onBlur}
                                      triggerRef={field.ref}
                                      disabled={!on || pending}
                                      placeholder="Grade"
                                      options={options.grades.map((g) => ({ value: g, label: g }))}
                                    />
                                  )}
                                />
                              </div>
                            </div>
                            <FieldError id={`${gradeId(m.code)}-err`} className="pl-[30px]">
                              {error}
                            </FieldError>
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                );
              })}
              <p role="status" className="m-0 text-[14px] text-ink-2">
                {ticked.length ? `${ticked.length} module${ticked.length === 1 ? "" : "s"} ticked, ${credits} credits.` : "Nothing ticked yet."}
              </p>
            </>
          )}
        </fieldset>

        <fieldset className="m-0 flex flex-col gap-3 border-0 p-0" disabled={pending}>
          <legend className="mb-1 p-0 text-[17px] font-semibold">Placement exams</legend>
          <Hint>Tick each one you&apos;ve cleared, by passing the exam or taking the remedial course.</Hint>
          {options.placements.map((p) => {
            const method = placements?.[p.subject] ?? "";
            const box = `ob-pl-${p.subject}`;
            return (
              <div key={p.subject} className="flex flex-col gap-2 rounded-[16px] border border-edge bg-card px-4 py-3">
                <div className="flex items-center gap-3">
                  <input
                    id={box}
                    type="checkbox"
                    checked={!!method}
                    onChange={(e) => setValue(`placements.${p.subject}`, e.target.checked ? "exam" : "")}
                    className="size-[18px] shrink-0 accent-[#2440D6]"
                  />
                  <label htmlFor={box} className="cursor-pointer text-[14px] font-semibold">
                    {p.name}
                  </label>
                </div>
                {method && (
                  <div role="radiogroup" aria-label={`How you cleared the ${p.name}`} className="flex flex-wrap gap-x-5 gap-y-1.5 pl-[30px] text-[14px]">
                    {(
                      [
                        ["exam", "Passed the exam"],
                        ["remedial_course", `Took ${formatCode(p.remedial)}`],
                      ] as const
                    ).map(([value, label]) => (
                      <label key={value} className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          name={`pl-${p.subject}`}
                          checked={method === value}
                          onChange={() => setValue(`placements.${p.subject}`, value)}
                          className="size-4 accent-[#2440D6]"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </fieldset>

        <Button type="submit" size="lg" disabled={pending} aria-busy={pending || undefined} className="mt-1.5 w-full">
          {pending ? (
            <>
              Building your map
              <PendingDots />
            </>
          ) : (
            "Build my map"
          )}
        </Button>
      </form>
    </div>
  );
}
