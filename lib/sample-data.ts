import type {
  ClassMeeting,
  CreditSummary,
  DraftItem,
  Module,
  RegistrationWindow,
  Section,
  SessionUser,
  Term,
} from "./types";

// Sample data from APP_HANDOFF.md section 9, matching the reference pages.
// Only lib/data.ts and lib/auth.ts read this file; the Drizzle/Postgres and
// Better Auth versions replace them without touching any component.

/** "Today" for the sample student, so the week view matches the reference. */
export const SAMPLE_TODAY = "2026-10-02";

/** Delay on every sample read so the loading skeletons are visible. */
export const SAMPLE_LATENCY_MS = 700;

/** Sample password for both sample accounts. */
export const SAMPLE_PASSWORD = "routeplanner";

export const PROGRAMMES = [
  "BSc Software Engineering",
  "BSc Information Systems and Technology",
  "BSc Applied Computer Technology",
] as const;

export const SAMPLE_STUDENT: SessionUser = {
  name: "Wanjiru Kamau",
  email: "wkamau@usiu.ac.ke",
  role: "student",
  studentId: "667812",
  programme: "BSc Software Engineering",
  year: 3,
};

export const SAMPLE_ADMIN: SessionUser = {
  name: "Achieng Odhiambo",
  email: "aodhiambo@usiu.ac.ke",
  role: "admin",
  studentId: null,
  programme: null,
  year: null,
};

// Listed in map order: the map draws each year as a column, top to bottom.
export const MODULES: Module[] = [
  { code: "SWE1010", title: "Introduction to Programming", shortTitle: "Intro to Programming", credits: 3, year: 1, category: "core", prerequisites: [], offered: "Fall and Spring" },
  { code: "SWE1020", title: "Computing Fundamentals", credits: 3, year: 1, category: "core", prerequisites: [], offered: "Fall and Spring" },
  { code: "MTH1109", title: "Calculus I", credits: 3, year: 1, category: "math", prerequisites: [], offered: "Fall, Spring and Summer" },
  { code: "SWE2020", title: "Object-Oriented Programming", credits: 3, year: 2, category: "core", prerequisites: ["SWE1010"], offered: "Fall and Spring" },
  { code: "SWE2030", title: "Data Structures", credits: 3, year: 2, category: "core", prerequisites: ["SWE1010", "SWE1020"], offered: "Fall and Spring" },
  { code: "MTH2210", title: "Discrete Mathematics", credits: 3, year: 2, category: "math", prerequisites: ["MTH1109"], offered: "Fall and Spring" },
  { code: "SWE3030", title: "Software Engineering Methods", shortTitle: "Software Eng. Methods", credits: 3, year: 3, category: "core", prerequisites: ["SWE2020", "MTH2210"], offered: "Fall and Spring" },
  { code: "SWE3040", title: "Web Application Development", shortTitle: "Web App Development", credits: 3, year: 3, category: "core", prerequisites: ["SWE2020"], offered: "Fall and Spring" },
  { code: "SWE3050", title: "Database Systems", credits: 3, year: 3, category: "core", prerequisites: ["SWE2030"], offered: "Fall and Spring" },
  { code: "SWE3060", title: "Human-Computer Interaction", credits: 3, year: 3, category: "core", prerequisites: ["SWE2020"], offered: "Fall" },
  { code: "SWE4040", title: "Software Architecture", credits: 3, year: 4, category: "core", prerequisites: ["SWE3030"], offered: "Fall and Spring" },
  { code: "SWE4900", title: "Final Project", credits: 3, year: 4, category: "core", prerequisites: ["SWE4040", "SWE3050"], offered: "Spring" },
  { code: "SWE4050", title: "Cloud Computing", credits: 3, year: 4, category: "core", prerequisites: ["SWE3050"], offered: "Fall" },
  { code: "SWE4060", title: "DevOps Practice", credits: 3, year: 4, category: "core", prerequisites: ["SWE4050"], offered: "Spring" },
];

/** The sample student's passed modules. */
export const COMPLETED = ["SWE1010", "SWE1020", "MTH1109", "SWE2020", "SWE2030", "MTH2210"];

/** Modules the sample student is taking this term. */
export const ENROLLED = ["SWE3050", "SWE3060"];

export const TIMETABLE: ClassMeeting[] = [
  { code: "SWE3050", title: "Database Systems", day: 1, start: "10:00", end: "11:30" },
  { code: "SWE3060", title: "Human-Computer Interaction", day: 2, start: "14:00", end: "15:30" },
  { code: "SWE3050", title: "Database Systems", day: 3, start: "10:00", end: "11:30" },
  { code: "SWE3060", title: "Human-Computer Interaction", day: 4, start: "14:00", end: "15:30" },
];

export const PLAN: Term[] = [
  { name: "Fall 2026", when: "now", codes: ["SWE3050", "SWE3060"] },
  { name: "Spring 2027", when: "next", codes: ["SWE3030", "SWE3040"] },
  { name: "Fall 2027", when: "later", codes: ["SWE4040", "SWE4050"] },
  { name: "Spring 2028", when: "later", graduation: true, codes: ["SWE4900"] },
];

export const REGISTRATION: RegistrationWindow = { term: "Spring 2027", closes: "15 Jan", maxCredits: 18 };

export const SECTIONS: Record<string, Section[]> = {
  SWE3030: [
    { id: "A", label: "A: Mon and Wed, 08:30" },
    { id: "B", label: "B: Tue and Thu, 13:00" },
  ],
  SWE3040: [
    { id: "A", label: "A: Tue and Thu, 10:00" },
    { id: "B", label: "B: Fri, 09:00" },
  ],
};

/** Saved selection on the Register page, seeded from the Spring 2027 plan. */
export const REGISTRATION_DRAFT: DraftItem[] = [
  { code: "SWE3030", section: "A" },
  { code: "SWE3040", section: "" },
];

// The module table above only holds the software engineering route, so the
// credit totals (which include general education) are given directly.
export const CREDITS: CreditSummary = {
  completed: 78,
  inProgress: 6,
  required: 124,
  byRequirement: [
    { label: "Core software engineering", completed: 42, inProgress: 6, required: 75 },
    { label: "Mathematics", completed: 12, inProgress: 0, required: 15 },
    { label: "General education", completed: 24, inProgress: 0, required: 25 },
    { label: "Electives", completed: 0, inProgress: 0, required: 9 },
  ],
  bySemester: [
    { term: "Fall 24", credits: 15 },
    { term: "Spring 25", credits: 15 },
    { term: "Summer 25", credits: 6 },
    { term: "Fall 25", credits: 15 },
    { term: "Spring 26", credits: 15 },
    { term: "Summer 26", credits: 12 },
    { term: "Fall 26", credits: 6, inProgress: true },
  ],
  graduationTerm: "Spring 2028",
  creditsPerSemester: 15,
  updated: "2 Oct 2026",
};

export const LAST_REGISTRATION_CONFIRMED = "Fall 2026";
