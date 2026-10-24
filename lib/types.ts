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
  /** The Better Auth user ID, which is also the student's key in `students`. */
  id: string;
  name: string;
  email: string;
  role: Role;
  /** The 6-digit student number, set by /welcome. */
  studentId: string | null;
  programme: string | null;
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

/** What /welcome offers: each programme's required modules, passing grades and the placement exams. */
export interface OnboardingOptions {
  programmes: {
    code: string;
    name: string;
    modules: { code: string; title: string; credits: number; year: number; semester: number }[];
  }[];
  grades: string[];
  placements: { subject: string; name: string; remedial: string }[];
}

export type Season = "fall" | "spring" | "summer";

/** A term as the admin Terms page shows it. Dates are YYYY-MM-DD. */
export interface AdminTerm {
  id: number;
  name: string;
  season: Season;
  year: number;
  startsOn: string;
  endsOn: string;
  registrationOpensOn: string;
  registrationClosesOn: string;
  sections: number;
  /** Where today (Nairobi) falls against the term's dates. */
  status: "now" | "registration" | "upcoming" | "ended";
}

/** One weekly class of a section. weekday: 1 = Monday … 7 = Sunday; times are HH:MM. */
export interface SectionMeeting {
  weekday: number;
  startsAt: string;
  endsAt: string;
  room: string;
}

/** A section as the admin Sections page shows it. */
export interface AdminSection {
  id: number;
  termId: number;
  module: string;
  title: string;
  code: string;
  capacity: number;
  instructor: string;
  meetings: SectionMeeting[];
  enrolled: number;
}

/** A save the database refused: its message, and the form field it belongs to when there is one. */
export type Refusal = { ok: false; field: string | null; message: string };

/* ------------------------------------------------------------- admin views */

/** One "module needs module" link, with the grade it needs when that isn't just a pass. */
export interface AdminPrerequisite {
  module: string;
  moduleTitle: string;
  needs: string;
  needsTitle: string;
  minGrade: string | null;
}

export interface AdminStudent {
  id: string;
  name: string;
  email: string;
  /** Null until the student finishes /welcome. */
  studentNumber: string | null;
  classLevel: string | null;
  unitsPassed: number;
  unitsRequired: number;
  /** Modules registered for and not yet graded. */
  registered: number;
  /** How the account signs in: "password", "google" or both. */
  signIn: ("password" | "google")[];
  joined: string;
}

export interface AdminStudentDetail {
  byRequirement: RequirementProgress[];
  placements: { name: string; cleared: "exam" | "remedial_course" | null }[];
  registrations: { code: string; title: string; section: string; term: string }[];
}

/** Next-term demand for one module: who could take it against the seats offered. */
export interface DemandRow {
  code: string;
  title: string;
  /** Students who meet every rule for it and haven't passed or registered for it. */
  ready: number;
  registered: number;
  sections: number;
  seats: number;
}

export interface DepartmentReport {
  /** The term registration is open for, or the next one; null when no terms are entered. */
  term: string | null;
  students: number;
  unfinished: number;
  byLevel: { level: string; count: number }[];
  demand: DemandRow[];
}
