export type ModuleState = "completed" | "enrolled" | "ready" | "locked";

export type Category = "core" | "math" | "gened" | "elective";

export interface Module {
  code: string;
  title: string;
  /** Shorter title for tight spots such as map pills and plan columns. */
  shortTitle?: string;
  credits: number;
  year: 1 | 2 | 3 | 4;
  category: Category;
  prerequisites: string[];
  offered: string;
}

export interface StudentModule extends Module {
  state: ModuleState;
}

export interface Section {
  id: string;
  label: string;
}

export interface ClassMeeting {
  code: string;
  title: string;
  /** ISO weekday, 1 = Monday. */
  day: number;
  start: string;
  end: string;
}

export type Role = "student" | "admin";

export interface SessionUser {
  name: string;
  email: string;
  role: Role;
  studentId: string | null;
  programme: string | null;
  year: number | null;
}

export interface Term {
  name: string;
  /** Position relative to the current term: past, now, next or later. */
  when: "now" | "next" | "later";
  graduation?: boolean;
  codes: string[];
}

export interface RequirementProgress {
  label: string;
  completed: number;
  inProgress: number;
  required: number;
}

export interface SemesterCredits {
  term: string;
  credits: number;
  inProgress?: boolean;
}

export interface CreditSummary {
  completed: number;
  inProgress: number;
  required: number;
  byRequirement: RequirementProgress[];
  bySemester: SemesterCredits[];
  graduationTerm: string;
  creditsPerSemester: number;
  updated: string;
}

export interface RegistrationWindow {
  term: string;
  closes: string;
  maxCredits: number;
}

export interface DraftItem {
  code: string;
  section: string;
}

export interface NextStep {
  title: string;
  body?: string;
  action?: { label: string; href: string; primary?: boolean };
  done?: boolean;
}
