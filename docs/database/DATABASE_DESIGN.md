# CoursePath database design

*SWE 4900, log book meeting 3: database systems development. Normalised to 3NF.*

CoursePath stores the BSc Software Engineering catalogue (USIU-A advising form, **2023–2024 catalog, sheet "SWE UG23"**), the rules for taking each course, and each student's progress. It runs on PostgreSQL through Drizzle ORM. Better Auth manages the login tables.

The design follows one rule throughout: **store each fact once, and work out everything that can be worked out.** Units completed, class level (Freshman → Senior), whether a module is ready or locked, credit totals and the expected graduation term are never stored. Queries compute them, so they can't drift out of date.

## 1. Entity relationship diagram

```mermaid
erDiagram
  user ||--o| students : "has profile"
  user ||--o{ session : "signs in"
  user ||--o{ account : "credentials"

  programmes ||--|{ programme_requirements : "needs credits in"
  requirement_categories ||--o{ programme_requirements : "counted in"
  programme_requirements ||--o{ programme_modules : "category of"
  modules ||--o{ programme_modules : "placed in"

  modules ||--o{ prerequisites : "needs"
  modules ||--o{ prerequisites : "unlocks"
  grades |o--o{ prerequisites : "minimum grade"
  placement_tests |o--o{ modules : "gates"
  class_levels |o--o{ modules : "minimum standing"

  programmes ||--o{ students : "studied by"
  students ||--o{ student_placements : "passed"
  placement_tests ||--o{ student_placements : "taken as"
  students ||--o{ prior_credits : "earned before"
  modules ||--o{ prior_credits : "credited as"
  grades ||--o{ prior_credits : "graded"

  terms ||--o{ sections : "runs"
  modules ||--o{ sections : "taught as"
  sections ||--o{ section_meetings : "meets"
  students ||--o{ enrollments : "registers"
  sections ||--o{ enrollments : "holds"
  grades |o--o{ enrollments : "graded"
  students ||--o{ planned_modules : "plans"
  modules ||--o{ planned_modules : "planned"
  terms ||--o{ planned_modules : "for term"

  programmes {
    int id PK
    text code UK "SWE-UG23"
    text name
    text catalog_label
  }
  requirement_categories {
    smallint id PK
    text code UK "major, maths, …"
    text name UK
  }
  programme_requirements {
    int programme_id PK, FK
    smallint category_id PK, FK
    smallint credits_required
  }
  modules {
    int id PK
    text code UK "SWE3030"
    text title
    smallint credits
    smallint placement_test_id FK
    smallint min_class_level_id FK
  }
  programme_modules {
    int programme_id PK, FK
    int module_id PK, FK
    smallint category_id FK
    bool is_required
    smallint recommended_year
    smallint recommended_semester
  }
  prerequisites {
    int module_id PK, FK
    int prerequisite_module_id PK, FK
    text min_grade FK
  }
  grades {
    text code PK "A … F"
    smallint rank UK
    numeric points
    bool is_pass
  }
  class_levels {
    smallint id PK
    text code UK
    text name
    smallint min_units UK
  }
  placement_tests {
    smallint id PK
    text subject UK "IST, ENG, MTH"
    text name
    text remedial_course_code
  }
  user {
    uuid id PK
    text name
    text email UK
    text role "student or admin"
  }
  students {
    uuid user_id PK, FK
    text student_number UK
    int programme_id FK
  }
  student_placements {
    uuid student_id PK, FK
    smallint placement_test_id PK, FK
    enum method
  }
  prior_credits {
    uuid student_id PK, FK
    int module_id PK, FK
    text grade FK
  }
  terms {
    int id PK
    enum season
    smallint year
    date starts_on
    date ends_on
    date registration_opens_on
    date registration_closes_on
  }
  sections {
    int id PK
    int module_id FK
    int term_id FK
    text code
    smallint capacity
  }
  section_meetings {
    int section_id PK, FK
    smallint weekday PK
    time starts_at PK
    time ends_at
    text room
  }
  enrollments {
    int id PK
    uuid student_id FK
    int section_id FK
    enum status
    text grade FK
  }
  planned_modules {
    uuid student_id PK, FK
    int module_id PK, FK
    int term_id FK
  }
```

21 tables in total: 17 for CoursePath and 4 that Better Auth manages (`user`, `session`, `account`, `verification`).

## 2. From the advising form to 3NF

### Unnormalised (UNF): the form as one table

The advising form is a flat list. Taken as-is, a table of it would look like this:

| Programme | Course | Title | Prerequisite | Units | Placement |
|---|---|---|---|---|---|
| SWE UG23 | ENG 2206 | Composition II | GRM 2000, ENG 1106 (Grade C & above) | 3 | Y2 S1 |
| SWE UG23 | SEN 4800 | Integrated Seminar | ENG2206 (Grade C & above) & Senior Standing | 3 | Y4 S1 |
| SWE UG23 | IST 1020 | Introduction to Information Systems | Pass IST Placement Exam or IST 0999 | 3 | Y1 S1 |
| SWE UG23 | Foreign language I | Choose one: FRN1000, SPN1000, JPN1000, CHI1000, SWA1000, ARB1000 | | 3 | Y2 S1 |

A student's record adds more repeating data: every course taken, with its grade, term, section and class times ("Mon & Wed 10:00").

Problems: the Prerequisite cell holds lists and mixed rule types. Updating a course title means editing every row that mentions it. A course can't exist until it's placed in a programme. And deleting the last student who took a section loses the section's timetable.

### First normal form (1NF): one value per cell, no repeating groups

| Repeating or mixed value | Becomes |
|---|---|
| "GRM 2000, ENG 1106 (Grade C & above)" | Two rows in `prerequisites`, one per course, with `min_grade = 'C'` on the ENG 1106 row |
| "… & Senior Standing" | `modules.min_class_level_id` → `class_levels` (Senior = 90+ units) |
| "Pass IST Placement Exam or IST 0999" | `modules.placement_test_id` → `placement_tests`, and a student's pass is a row in `student_placements` |
| "Choose one: FRN1000, SPN1000 …" | Twelve rows in `modules` (FRN1000 … ARB1001), each in `programme_modules` with `is_required = false` |
| "Mon & Wed 10:00" | Two rows in `section_meetings` |
| A student's list of courses | One row per course in `enrollments` (or `prior_credits`) |

Every table now has a primary key and atomic values.

### Second normal form (2NF): no partial dependencies

A partial dependency exists when a column depends on only part of a composite key. Each composite-key table was checked:

| Table (composite key) | Column that would break 2NF | Where it lives instead |
|---|---|---|
| `prerequisites` (module_id, prerequisite_module_id) | Module title, credits (depend on module_id alone) | `modules` |
| `programme_modules` (programme_id, module_id) | Credits (depend on module_id alone) | `modules` |
| `programme_requirements` (programme_id, category_id) | Category name (depends on category_id alone) | `requirement_categories` |
| `section_meetings` (section_id, weekday, starts_at) | Module code, capacity (depend on section_id alone) | `sections` |
| `prior_credits` (student_id, module_id) | Student number (depends on student_id alone) | `students` |

What stays in each of these tables depends on the whole key. For example, a module's category and its year/semester position depend on *which programme* it's in, as well as which module it is.

### Third normal form (3NF): no transitive dependencies

A transitive dependency is a non-key column that depends on another non-key column. These were removed:

| Would-be column | Why it's transitive | What CoursePath does |
|---|---|---|
| `enrollments.module_id`, `enrollments.term_id` | section → module and section → term | Store only `section_id`; join through `sections` |
| `students.year_of_study` / class level | Depends on units completed, which depends on passed courses | Computed by `student_class_level()` |
| `students.units_completed` | Depends on the student's passed courses | Computed by `student_units_completed()` |
| `programmes.total_units` (150) | Depends on the category requirements | `SUM(programme_requirements.credits_required)` |
| `modules.year` | APT 3010 is Year 2 and APP 4080 is Year 3 in SWE, so year depends on (programme, module) | `programme_modules.recommended_year` |
| `enrollments.grade_points` | Depends on the grade letter | `grades.points` |
| `modules.remedial_course` | Depends on the placement exam, not the module | `placement_tests.remedial_course_code` |

Every non-key column in every table now depends on the key, the whole key, and nothing but the key.

## 3. Integrity rules

**Declared in the schema (Drizzle → SQL):**
- Primary, unique and foreign keys on every table. Composite FK `programme_modules (programme_id, category_id) → programme_requirements`, so a module can only be placed in a category its programme requires.
- `ON DELETE RESTRICT` where losing data would be wrong (a module other modules depend on can't be deleted). `CASCADE` where the child means nothing alone (a section's meeting times).
- CHECK constraints: module code format `^[A-Z]{3}[0-9]{4}$`, credits 1–6, title not blank, 6-digit student number, a module can't need itself, term end after start, registration closes after it opens, weekday 1–7, meeting end after start, positive capacity, a withdrawn enrolment has no grade, role is `student` or `admin`.

**Triggers and functions (`drizzle/0001_integrity.sql`):**
- **No prerequisite loops.** Before a prerequisite is saved, a recursive query follows the new prerequisite's own chain. If it reaches the module being changed, the insert is refused. The admin screen runs Kahn's algorithm first to show the loop; the trigger is the backstop.
- **`module_blockers(student, module)`** returns every reason a student can't take a module yet, in plain language: missing prerequisite, grade too low ("ENG 2206 needs a C or better in ENG 1106."), placement exam not passed, class standing too low, already passed, or two attempts used (the form's repeat rule). The map, the Register page and the registration trigger all use it, so the rules live in one place.
- **Registration guard.** On registering, it checks the registration window, a duplicate registration, every blocker above, and seats left.
- **Profiles.** Only a `student` user can have a student profile.
- **Row Level Security** is on for every table. The app connects as the table owner, so it isn't affected, while Supabase's public API can read nothing.

**In the app (`lib/db/queries.ts`):** the per-term credit cap (18), checked inside the same transaction as the inserts, so a registration that's too heavy saves nothing.

## 4. Problems found in the advising form

Loading the real catalogue through CoursePath's loop check turned up these issues. They're listed in `lib/db/seed/catalogue.ts` and printed on every seed run.

1. **A prerequisite loop.** SWE 3020 lists SWE 3050 as its prerequisite, and SWE 3050 lists SWE 3020. Neither could ever be taken. The loop is in both the UG20 and UG23 forms. The form schedules SWE 3020 first, so the seed keeps "SWE 3050 needs SWE 3020" and leaves the other link out. That leaves SWE 3020 with no prerequisite at all, so its real one should be confirmed with the department.
2. **Out-of-order prerequisites.** SWE 3030 and SWE 3040 (Year 3, semester 2) need SWE 3050, which the form puts in Year 3, semester 3. SWE 2040 (Year 2, semester 3) needs APT 3040 (Year 3, semester 1). These are kept as written. The planner will simply schedule them later.
3. **Title mismatch.** SWE 2040 is "Programming with Networks" in UG23 and "Programming with Frameworks" in UG20. The UG23 wording is kept.

(The UG20 form also had a three-way loop: APT 2080 → APT 2010 → SWE 2030 → APT 2080. UG23 fixed it by making APT 2080 need IST 1020.)

## 5. Assumptions to confirm

- **Categories.** The form doesn't name requirement categories. CoursePath groups the 50 courses as: Software engineering major 96, Mathematics 15, University core 21, General education electives 6 (NSC 2215 required, plus one more), Foreign language 6 and Software engineering electives 6. That totals 150 units.
- **Grade scale.** A to F with plus/minus, 4.0 points, D and above passes. Check this against the current catalogue.
- **Credit cap.** 18 credits a term. The form doesn't state one.
- **Language titles.** French I, French II and so on are inferred from the codes (FRN1000, FRN1001). The form lists only codes.
- **One catalogue.** Prerequisites are stored once, for the 2023–2024 catalog. The UG20 sheet has different rules for some courses, so supporting several catalogue years would need a `catalog_id` on `prerequisites`.

## 6. Data dictionary

### Lookups

| Table | Column | Type | Rules |
|---|---|---|---|
| `grades` | code | text | PK. A, A-, B+, B, B-, C+, C, C-, D+, D, F |
| | rank | smallint | Unique; higher is better (A = 11, F = 1) |
| | points | numeric(3,2) | 0–4 |
| | is_pass | boolean | |
| `class_levels` | id | smallint | PK, identity |
| | code / name | text | Unique code: freshman, sophomore, junior, senior |
| | min_units | smallint | Unique, ≥ 0 (0, 30, 60, 90) |
| `placement_tests` | id | smallint | PK, identity |
| | subject | text | Unique: IST, ENG, MTH |
| | name | text | |
| | remedial_course_code | text | IST0999, ENG0999, MTH1105 |
| `requirement_categories` | id | smallint | PK, identity |
| | code / name | text | Both unique |

### Programme and catalogue

| Table | Column | Type | Rules |
|---|---|---|---|
| `programmes` | id | int | PK, identity |
| | code | text | Unique, `^[A-Z0-9-]{2,16}$` (SWE-UG23) |
| | name, catalog_label | text | |
| `programme_requirements` | programme_id, category_id | int, smallint | Composite PK; FKs |
| | credits_required | smallint | > 0 |
| `modules` | id | int | PK, identity |
| | code | text | Unique, `^[A-Z]{3}[0-9]{4}$` |
| | title | text | Not blank |
| | credits | smallint | 1–6 |
| | placement_test_id | smallint | FK, optional |
| | min_class_level_id | smallint | FK, optional |
| `programme_modules` | programme_id, module_id | int | Composite PK |
| | category_id | smallint | FK (with programme_id) → programme_requirements |
| | is_required | boolean | false for pool options |
| | recommended_year | smallint | 1–4 |
| | recommended_semester | smallint | 1–3 |
| `prerequisites` | module_id, prerequisite_module_id | int | Composite PK; FKs; not equal; no loops (trigger) |
| | min_grade | text | FK → grades, optional |

### Students

| Table | Column | Type | Rules |
|---|---|---|---|
| `user` (Better Auth) | id | uuid | PK |
| | email | text | Unique |
| | role | text | `student` (default) or `admin` |
| `students` | user_id | uuid | PK; FK → user; that user must be a student |
| | student_number | text | Unique, 6 digits |
| | programme_id | int | FK |
| `student_placements` | student_id, placement_test_id | uuid, smallint | Composite PK |
| | method | enum | exam, remedial_course |
| `prior_credits` | student_id, module_id | uuid, int | Composite PK |
| | grade | text | FK → grades |

### Terms, registration and plans

| Table | Column | Type | Rules |
|---|---|---|---|
| `terms` | id | int | PK; (season, year) unique |
| | season | enum | fall, spring, summer |
| | starts_on, ends_on | date | ends after starts |
| | registration_opens_on, registration_closes_on | date | closes on or after opens |
| `sections` | id | int | PK; (module, term, code) unique |
| | code | text | `^[A-Z]{1,2}[0-9]?$` (A, B) |
| | capacity | smallint | > 0, default 40 |
| `section_meetings` | section_id, weekday, starts_at | int, smallint, time | Composite PK; weekday 1–7 |
| | ends_at | time | after starts_at |
| `enrollments` | id | int | PK; (student, section) unique |
| | status | enum | registered, withdrawn |
| | grade | text | FK → grades; empty until posted; never on a withdrawn row |
| `planned_modules` | student_id, module_id | uuid, int | Composite PK |
| | term_id | int | FK |

## 7. Key queries

- **Prerequisite chain** (one query, recursive CTE): `getPrerequisiteChain('SWE2040')` returns IST 1020 → APT 2080 → SWE 2030 → APT 2010 → APT 3040.
- **Order and loops** (Kahn's algorithm, `lib/graph.ts`): orders all 67 modules, gives each a depth, and names the chain behind any loop (adding SWE 3050 to SWE 3020 returns SWE 3020 → SWE 3050).
- **Critical path:** every module on the longest chain. For SWE UG23 that's 6 links: IST 1020 → APT 2080 → SWE 2030 → APT 2010 → APT 3040 → SWE 2040 / APT 3060.
- **Module state per student:** completed, in progress, registered, ready or locked, with the blocker messages, in one query (`getStudentModules`).
- **Credit report:** per category (capped at what each category needs), totals, units and class level (`getCreditSummary`), plus credits per term (`getCreditsByTerm`).

## 8. Testing

`npm run db:check` runs 34 checks against a migrated, seeded database. It creates its own test students and terms, and removes them afterwards. It covers:
- the catalogue totals
- the topological order and the critical path
- the recursive CTE
- both loop checks, including the form's real SWE 3020 ↔ SWE 3050 loop
- each CHECK and foreign key
- the student-only profile rule
- module states and blocker messages
- registration success, plus each refusal: duplicate, grade too low, capstone standing, credit cap (nothing saved), full section, closed window, attempt limit
- grade posting, which unlocks the next module
- RLS on every table
