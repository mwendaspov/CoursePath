import { z } from "zod";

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

export const profileSchema = z.object({
  studentId: z.string().trim().min(1, "Enter your student ID. You'll find it on your student card."),
  programme: z.string().min(1, "Choose your programme."),
  year: z.string().min(1, "Choose your year of study."),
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

export type SignInValues = z.infer<typeof signInSchema>;
export type SignUpValues = z.infer<typeof signUpSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;
export type ModuleValues = z.infer<typeof moduleSchema>;
