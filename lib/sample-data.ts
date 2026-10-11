import type { SessionUser } from "./types";

// What's left of the sample data from APP_HANDOFF.md section 9. The catalogue,
// progress and registration now come from Postgres (lib/data.ts). Only the
// sample sign-in (lib/auth.ts, replaced by Better Auth in Meeting 4) and the
// /welcome programme list (replaced in phase 4) still read this file.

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
