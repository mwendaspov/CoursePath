"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { FieldError } from "./ui";

/** shadcn Select wired for forms: label via aria-labelledby, error via aria-describedby. */
export function SelectField({
  id,
  labelId,
  value,
  onChange,
  onBlur,
  placeholder,
  options,
  error,
  disabled,
  size,
  className,
  triggerRef,
}: {
  id: string;
  labelId?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder: string;
  options: readonly { value: string; label: string }[];
  error?: string;
  disabled?: boolean;
  size?: "md" | "sm";
  className?: string;
  triggerRef?: React.Ref<HTMLButtonElement>;
}) {
  return (
    <>
      <Select value={value || undefined} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger
          ref={triggerRef}
          id={id}
          size={size}
          onBlur={onBlur}
          aria-labelledby={labelId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          className={cn(className)}
        >
          {/* Passing the label avoids a blank trigger before hydration. */}
          <SelectValue placeholder={placeholder}>{options.find((o) => o.value === value)?.label}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldError id={`${id}-err`}>{error}</FieldError>
    </>
  );
}
