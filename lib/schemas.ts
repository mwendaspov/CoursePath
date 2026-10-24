import { z } from "zod";
import { formatCode } from "./utils";

// Validation rules and messages from APP_HANDOFF.md section 6. Shared by the
// forms (React Hook Form) and the server actions.

export const signInSchema = z.object({
  email: z.string().trim().min(1, "Enter your email.").pipe(z.email("Enter your email.")),
  password: z.string().min(1, "Enter your password."),
});

export const signUpSchema = z.object({
  name: z.string().trim().min(1, "Enter your full name."),
  email: z
    .string()
    .trim()
    .min(1, "Use your USIU email.")
    .pipe(z.email("Use your USIU email."))
    .refine((v) => v.toLowerCase().endsWith("@usiu.ac.ke"), "Use your USIU email."),
  password: z.string().min(8, "Use at least 8 characters."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1, "Enter your email.").pipe(z.email("Enter your email.")),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters."),
    confirm: z.string().min(1, "Type the new password again."),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The two passwords don't match." });

export const profileSchema = z.object({
  studentId: z
    .string()
    .trim()
    .min(1, "Enter your student ID. You'll find it on your student card.")
    .regex(/^\d{6}$/, "Your student ID has 6 digits."),
  programme: z.string().min(1, "Choose your programme."),
  /** One row per required module; a ticked one needs its grade. */
  completed: z
    .array(z.object({ code: z.string(), ticked: z.boolean(), grade: z.string() }))
    .superRefine((rows, ctx) =>
      rows.forEach((r, i) => {
        if (r.ticked && !r.grade) ctx.addIssue({ code: "custom", path: [i, "grade"], message: `Choose your grade for ${formatCode(r.code)}.` });
      }),
    ),
  /** Placement subject (IST, ENG, MTH) to how it was cleared; empty when it hasn't been. */
  placements: z.record(z.string(), z.enum(["", "exam", "remedial_course"])),
});

// Date order, duplicate terms and duplicate section codes are left to the
// database, which refuses them with its own message.

export const termSchema = z.object({
  season: z.string().refine((v) => ["fall", "spring", "summer"].includes(v), "Choose a season."),
  year: z.string().regex(/^\d{4}$/, "Enter the year, like 2027."),
  startsOn: z.string().min(1, "Enter the day classes begin."),
  endsOn: z.string().min(1, "Enter the last day of the term."),
  registrationOpensOn: z.string().min(1, "Enter the day registration opens."),
  registrationClosesOn: z.string().min(1, "Enter the day registration closes."),
});

export const sectionSchema = z.object({
  termId: z.string().min(1, "Choose a term."),
  module: z.string().min(1, "Choose a module."),
  code: z.string().trim().min(1, "Enter a section code, like A."),
  capacity: z.string().regex(/^\d+$/, "Enter the number of seats."),
  instructor: z.string().trim(),
  meetings: z.array(
    z.object({
      weekday: z.string().min(1, "Choose a day for each class."),
      startsAt: z.string().min(1, "Enter a start time for each class."),
      endsAt: z.string().min(1, "Enter an end time for each class."),
      room: z.string().trim(),
    }),
  ),
});

export const moduleSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Enter a module code.")
    .regex(/^[A-Z]{3}\d{4}$/, "Use three capital letters and four digits, like SWE3050."),
  title: z.string().trim().min(1, "Enter a title."),
  credits: z
    .string()
    .min(1, "Enter the credits.")
    .refine((v) => /^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 6, "Credits must be between 1 and 6."),
  year: z.string().min(1, "Choose a year."),
  prerequisites: z.array(z.string()),
});

export const prerequisiteSchema = z.object({
  module: z.string().min(1, "Choose the module."),
  needs: z.string().min(1, "Choose the module it needs."),
  /** Empty means any pass. */
  minGrade: z.string(),
});

export type SignInValues = z.infer<typeof signInSchema>;
export type SignUpValues = z.infer<typeof signUpSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
export type PrerequisiteValues = z.infer<typeof prerequisiteSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;
export type ModuleValues = z.infer<typeof moduleSchema>;
export type TermValues = z.infer<typeof termSchema>;
export type SectionValues = z.infer<typeof sectionSchema>;
