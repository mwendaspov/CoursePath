export type ModuleState = "completed" | "enrolled" | "ready" | "locked";

/** Requirement categories, as stored in requirement_categories.code. */
export type Category = "major" | "maths" | "university_core" | "gen_ed_electives" | "foreign_language" | "swe_electives";

export interface Module {
  code: string;
  title: string;
  /** Shorter title for tight spots such as map pills and plan columns. */
  shortTitle?: string;
  credits: number;
  year: 1 | 2 | 3 | 4;
  /** Semester within the year the advising form places it in (1–3). */
  semester?: number;
  category: Category;
  prerequisites: string[];
  offered: string;
}

export interface StudentModule extends Module {
  state: ModuleState;
  /** When locked, the first reason from the database ("ENG 2206 needs a C or better in ENG 1106."). */
  needs?: string | null;
  /** When locked, every reason from the database, for the map's side panel. */
  reasons?: string[];
  /** Set on a map placeholder for an unchosen pool slot: the modules the student can choose from. */
  pool?: Pick<Module, "code" | "title">[];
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
  /** Freshman, Sophomore, Junior or Senior, worked out from units completed. */
  classLevel: string;
}

export interface RegistrationWindow {
  term: string;
  /** Whether registration for `term` is open today. */
  open: boolean;
  opens: string;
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
