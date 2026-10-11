# CoursePath database: handoff to Claude Code

Log book meeting 3 (database systems development). This bundle replaces the sample data with a real PostgreSQL database holding the **USIU-A BSc Software Engineering catalogue (2023–2024, SWE UG23)**. It's normalised to 3NF and comes with migrations, a catalogue seed and 34 passing checks.

The design reasoning (ERD, UNF → 3NF, data dictionary, problems found in the advising form) is in `docs/database/DATABASE_DESIGN.md`.

## Files in this bundle

Every path is where the file belongs in the project. The queries reuse the project's existing `lib/graph.ts` (`topoSort`, `findLoops`, `criticalPath`); it isn't replaced.

| Path | What it is |
|---|---|
| `lib/db/schema.ts` | Drizzle schema, 17 CoursePath tables, constraints, relations |
| `lib/db/auth-schema.ts` | Better Auth tables, **generated**. Regenerate, never hand-edit |
| `lib/db/index.ts` | Postgres client (Supabase pooler-safe, hot-reload-safe) |
| `lib/db/queries.ts` | Server-only reads and writes the app calls |
| `lib/db/seed/catalogue.ts` | SWE UG23 catalogue, **generated** from the advising workbook |
| `lib/db/seed/index.ts` | Seeds reference data only. No students, terms or enrolments |
| `lib/better-auth.ts` | Better Auth server instance (email/password + admin roles). Your sample `lib/auth.ts` stays until Meeting 4 |
| `drizzle.config.ts` | drizzle-kit config |
| `drizzle/0000_init.sql` | Generated tables |
| `drizzle/0001_integrity.sql` | Hand-written: loop trigger, `module_blockers()`, registration guard, role rules, RLS |
| `drizzle/meta/*` | drizzle-kit snapshots. Keep them |
| `scripts/db-check.test.ts` | Database acceptance checks |
| `scripts/catalogue/build_catalogue.py` | Rebuilds `catalogue.ts` from the advising `.xls` |
| `.env.example` | Variables to fill in |

---

## Prompt to paste into Claude Code

> Read `docs/database/DATABASE_HANDOFF.md` and `docs/database/DATABASE_DESIGN.md`, then wire the CoursePath app to the database in this bundle. The schema, migrations, seed, queries and tests are already written and tested against PostgreSQL 16. Don't redesign them. If something in them has to change, tell me why first.
>
> Work in the order of section 3, and stop after each phase to show me it working: (1) install, scripts and env; (2) migrate, seed and run `npm run db:check` against my Supabase database; (3) replace the sample data behind `lib/data.ts` with the queries in `lib/db/queries.ts`, keeping the components unchanged where possible; (4) onboarding that records a student's past courses and placement exams; (5) admin pages for terms and sections, and the admin loop check using `addPrerequisite`.
>
> Never use `drizzle-kit push`. Schema changes go through `npm run db:generate` and `npm run db:migrate`, because `0001_integrity.sql` holds triggers that push would ignore.
>
> Do not add yourself as a co-author or contributor on any commit.

---

## 1. Setup

**Packages**

```bash
npm i drizzle-orm postgres better-auth dotenv server-only
npm i -D drizzle-kit tsx
```

Versions this was tested with: drizzle-orm 0.45.3, drizzle-kit 0.31.11, better-auth 1.7.7, postgres 3.4.9, Node 22.

**package.json scripts**

```json
{
  "db:generate": "drizzle-kit generate",
  "db:migrate": "drizzle-kit migrate",
  "db:seed": "tsx lib/db/seed/index.ts",
  "db:check": "node --conditions=react-server --import tsx --test --test-concurrency=1 scripts/db-check.test.ts",
  "db:studio": "drizzle-kit studio",
  "auth:generate": "npx auth@latest generate --config lib/better-auth.ts --output lib/db/auth-schema.ts --yes"
}
```

`--conditions=react-server` lets the tests import `queries.ts`, which is marked `server-only`.

**Environment** (`.env`, already git-ignored by create-next-app). From Supabase → Connect:
- `DATABASE_URL`: the transaction pooler (port 6543). The app uses this. `lib/db/index.ts` already sets `prepare: false`, which the pooler needs.
- `DIRECT_URL`: the session pooler (port 5432). Migrations and seeding use this.
- `BETTER_AUTH_SECRET`: generate with `openssl rand -base64 32`.
- `BETTER_AUTH_URL`: `http://localhost:3000`

`.env` rather than `.env.local`, so `drizzle-kit`, the seed and the tests read the same values Next.js does.

## 2. Commands

```bash
npm run db:migrate   # creates 21 tables, triggers, functions, RLS
npm run db:seed      # 67 modules, 44 prerequisite links, 150 units; prints the advising-form issues
npm run db:check     # 34 checks; must all pass
```

The seed is safe to run more than once. The test suite creates and then deletes its own students and terms (years 2091–2093).

To rebuild the catalogue after the department fixes the form:

```bash
pip install xlrd
python3 scripts/catalogue/build_catalogue.py "<path to Course Advising Forms .xls>" lib/db/seed/catalogue.ts
npm run db:seed
```

## 3. Phases

### Phase 1: install, scripts, env
Add the packages, scripts and `.env` above. `npx tsc --noEmit` passes.

### Phase 2: database up
Run migrate, seed and check against Supabase. In the Supabase dashboard, the Table Editor shows the 21 tables, and the security advisor reports no tables without RLS.

### Phase 3: real data behind `lib/data.ts`
Keep each component's props the same. Change only what `lib/data.ts` returns.

**Who's signed in.** Until Meeting 4 wires the auth screens, read the student from a dev-only `DEV_STUDENT_ID` env value. Remove that in Meeting 4.

**States.** The UI's four tags map to the database states like this:

| Database (`getStudentModules`) | UI tag |
|---|---|
| `completed` | done |
| `in_progress`, `registered` | enrolled |
| `ready` | ready |
| `locked` | locked |

Show `blockers[0].message` wherever the UI says "Needs …".

**Module codes.** Show them as the form writes them: `SWE 3030` (the SQL helper `display_code()` does this). Store and link them without the space.

**Map** (`getProgrammeGraph`):
- Show required modules, plus pool modules the student has chosen (passed, registered or planned).
- Show each unchosen pool slot as one placeholder pill: "Foreign language I", "General education elective", "SWE elective I/II".
- Column = `recommendedYear`. Order inside a column = `semester`, then `depth`.
- "My critical path": `getProgrammeGraph` returns the programme-wide `critical` set. For the student's own, keep the current `getCriticalPath()` in `lib/data.ts`. It already calls `criticalPath()` from `lib/graph.ts` with the student's states, so only its input changes.

**Register** (`confirmRegistration`):
- It returns `{ ok: true }` or `{ ok: false, reason, message }`.
- Show `message` inline in the danger-tinted row as designed. Never in a toast.
- The 18-credit cap is the `MAX_TERM_CREDITS` constant.

**Credit report:**
- `getCreditSummary` returns six categories now (Software engineering major 96, Mathematics 15, University core 21, General education electives 6, Foreign language 6, SWE electives 6). Total 150. Update the "By requirement" rows to match.
- `getCreditsByTerm` feeds the bar chart. A "Before CoursePath" bar covers prior credits.

**Header subtitle.** Show the class level (Freshman → Senior) from `getCreditSummary().classLevel`. Don't ask for or store a year of study.

**Prerequisite chain.** `getPrerequisiteChain(code)` feeds the "Needs" list in the map's side panel.

**Admin catalogue:**
- Read from `modules` and `programme_modules`. It shows "of 67 modules" now.
- When adding a prerequisite, call `addPrerequisite`. On a loop it returns `loops` in the same shape `findLoops` gives `saveModule` today, for example `[{ prerequisite: "SWE3050", chain: ["SWE3020", "SWE3050"] }]`. Draw the red loop panel from it and keep Save disabled.

### Phase 4: onboarding records history
`/welcome` can't ask only for "year of study" any more. CoursePath needs to know what the student has finished.
- **Keep** student ID and programme.
- **Replace** the Year select with a step "What have you completed?":
  - Required modules grouped by year, each with a tick box and a grade select.
  - Picking "I'm in Year 3" pre-ticks Years 1–2 as a shortcut. **Grades are never pre-filled.**
- **Add** three tick boxes for the IST, ENG and MTH placement exams ("passed the exam" or "took the remedial course").
- **Validation (rubric: empty fields):**
  - Every ticked module needs a grade: "Choose your grade for ENG 1106."
  - The student number needs 6 digits.
  - Use the same error summary and inline errors as the current design.
- **On submit,** in one transaction, insert `students`, `prior_credits` and `student_placements`.

### Phase 5: admin terms and sections
Registration needs terms and sections, and none are seeded.
- **Add** an admin **Terms** page and a **Sections** page, using the same table + edit-panel pattern as Modules (add, update, delete).
- **Enter** real dates from the USIU-A academic calendar. Don't invent them.
- **Expect** the database to refuse these, and show its message:
  - a term that ends before it starts
  - a registration window that closes before it opens
  - a duplicate section code

## 4. Rules that must hold

- No `drizzle-kit push`. Only generate + migrate.
- After changing `lib/better-auth.ts` plugins: run `npm run auth:generate`, then `db:generate` and `db:migrate`.
- Errors from triggers have SQLSTATE `P0001`. `detail` is a reason code; `message` is safe to show students. `queries.ts` already turns them into `{ ok: false, reason, message }`.
- `queries.ts` and `lib/db/*` are server-only. Never import them into a client component.
- Commits carry no AI co-author or contributor lines.

## 5. Acceptance checks

- [ ] `npm run db:check`: 34 passing, against Supabase.
- [ ] `npm run db:generate` prints "No schema changes".
- [ ] Map, Register, Report and Admin read from the database. No imports of `lib/sample-data.ts` remain in the app.
- [ ] The admin loop check refuses "SWE 3020 needs SWE 3050" and draws SWE 3020 → SWE 3050 → SWE 3020.
- [ ] A new student who enters a C- for ENG 1106 sees ENG 2206 locked, with "ENG 2206 needs a C or better in ENG 1106."
- [ ] With Senior standing missing, SWE 4900 shows both reasons: SWE 3090 and Senior standing.
- [ ] Submitting `/welcome` with a ticked module and no grade shows the summary and the inline error.
