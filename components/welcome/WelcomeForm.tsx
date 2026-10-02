"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { completeProfileAction } from "@/app/actions";
import { ErrorSummary, shake } from "@/components/app/form";
import { SelectField } from "@/components/app/SelectField";
import { Field, FieldError, inputClass, Label, PendingDots } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { profileSchema, type ProfileValues } from "@/lib/schemas";
import { cn } from "@/lib/utils";

const ids = { studentId: "ob-id", programme: "ob-prog", year: "ob-year" } as const;
const YEARS = [1, 2, 3, 4].map((y) => ({ value: String(y), label: `Year ${y}` }));

export function WelcomeForm({ firstName, programmes }: { firstName: string; programmes: string[] }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { studentId: "", programme: "", year: "" },
  });

  const submit = handleSubmit(
    async (values) => {
      setPending(true);
      const result = await completeProfileAction(values);
      if (result.ok) router.push(result.redirectTo);
      else setPending(false);
    },
    (errs) => shake(Object.keys(errs).map((k) => ids[k as keyof typeof ids])),
  );

  const summary = (Object.keys(ids) as (keyof typeof ids)[])
    .filter((k) => errors[k]?.message)
    .map((k) => ({ id: ids[k], message: errors[k]!.message! }));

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
        <span className="text-[14px] text-hint">Step 2 of 2: your programme</span>
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="h1 narrow:text-[30px]">Welcome, {firstName}.</h1>
        <p className="m-0 text-[16px] leading-[1.5] text-ink-2">
          Three details and your map is ready. You can change them later in Settings.
        </p>
      </div>

      <ErrorSummary items={summary} />

      <form noValidate aria-label="Finish your profile" onSubmit={submit} className="flex flex-col gap-[18px]">
        <Field>
          <Label htmlFor={ids.studentId}>Student ID</Label>
          <input
            id={ids.studentId}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            readOnly={pending}
            aria-invalid={errors.studentId ? true : undefined}
            aria-describedby={errors.studentId ? `${ids.studentId}-err` : undefined}
            className={cn(inputClass, "max-w-[240px] narrow:max-w-none")}
            {...register("studentId")}
          />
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
                onChange={field.onChange}
                onBlur={field.onBlur}
                triggerRef={field.ref}
                disabled={pending}
                placeholder="Select programme"
                options={programmes.map((p) => ({ value: p, label: p }))}
                error={errors.programme?.message}
              />
            )}
          />
        </Field>
        <Field>
          <Label id={`${ids.year}-label`} htmlFor={ids.year}>
            Year of study
          </Label>
          <Controller
            control={control}
            name="year"
            render={({ field }) => (
              <SelectField
                id={ids.year}
                labelId={`${ids.year}-label`}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                triggerRef={field.ref}
                disabled={pending}
                placeholder="Select year"
                options={YEARS}
                error={errors.year?.message}
                className="max-w-[240px] narrow:max-w-none"
              />
            )}
          />
        </Field>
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
