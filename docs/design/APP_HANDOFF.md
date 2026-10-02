# CoursePath app screens: handoff to Claude Code

This brief covers everything after the landing page: sign in and sign up, finishing a profile, the student dashboard, prerequisite map, module registration, credit report, and the admin module catalogue.

The landing page is already built (`app/page.tsx`, `components/landing/`). Reuse its tokens, fonts and `globals.css`. Don't restyle it, apart from the link changes in section 3.

## Files

| File | What it is |
|---|---|
| `docs/design/APP_HANDOFF.md` | This brief |
| `docs/design/app/*.html` | One reference page per screen and state. Open them in Chrome. The links between them work. |
| `docs/design/coursepath-landing-reference.html` | Landing reference, updated so Sign in and "Map my degree" open the pop-ups |

Reference pages:

| Screen | Content | Other states |
|---|---|---|
| Sign in pop-up | `app/sign-in-modal.html` | |
| Create account pop-up | `app/sign-up-modal.html` | |
| Finish your profile | `app/welcome.html` (shown with empty-field errors) | |
| Dashboard | `app/dashboard.html` | `app/dashboard-loading.html` |
| Prerequisite map | `app/map.html` (view toggle works) | `app/map-loading.html` |
| Register for modules | `app/register.html` (filter works) | `app/register-loading.html`, `app/register-empty.html` |
| Credit report | `app/report.html` | `app/report-loading.html` |
| Admin: modules | `app/admin.html` | `app/admin-loading.html` |

The reference pages are visual and behavioural specs, not production code. Rebuild them as React components with Tailwind.

---

## Prompt to paste into Claude Code

> Read `docs/design/APP_HANDOFF.md` and build the CoursePath app screens it describes, matching the reference pages in `docs/design/app/` at 1440px wide and adapting them to 390px. The landing page is already built; reuse its tokens and fonts, and only change the links listed in section 3.
>
> Work in this order and check each phase in the browser before moving on: (1) shared tokens and UI primitives, (2) the sign-in and sign-up pop-ups with intercepting routes plus `/welcome`, (3) the app shell, dashboard and its loading state, (4) prerequisite map, (5) register, (6) credit report, (7) admin modules.
>
> Use the sample data in section 9, kept in `lib/sample-data.ts` behind small functions in `lib/data.ts`, so the database and Better Auth can replace it later without touching the components. Install shadcn/ui and use the components listed in section 4, restyled to our tokens.
>
> Do not add yourself as a co-author or contributor on any commit.

---

## 1. Tokens (same as the landing page)

| Token | Value | Use |
|---|---|---|
| bg | `#F3F4F1` | Page ground and header |
| card | `#FFFFFF`, 1px `#E2E4E8` border, radius 20px | Cards |
| ink | `#15171C` | Text, completed state, active nav pill |
| ink-2 / ink-3 | `#4A4F59` / `#5B606A` | Body and secondary text |
| hairline | `#EEF0F2` | Dividers between list rows |
| skeleton | `#E9EBEE` | Skeleton blocks |
| accent | `#2440D6` (hover → ink, text-on-tint `#1A30A8`, tint `#E8ECFD`) | Primary actions, current selection, "ready" state only |
| danger | border `#C2361C`, text `#A82E17`, fill `#FFF7F5` | Errors and the loop warning only |
| success | text `#1B6339` | The "done" tick in Next steps only |

**Radii:**
- buttons, tags, nav pills and segmented controls are full pill
- cards 20px
- inputs 12px
- list-row hover 12px

**Type:**
- Page titles (h1 only): Bricolage Grotesque 700, 36px, letter-spacing -0.025em.
- Everything else: Instrument Sans. Card titles 16px/600, body 15px, hints 13px.
- Big numbers use Instrument Sans 600 with `tabular-nums`. Never the display font for data.
- JetBrains Mono only for module codes (`SWE3030`), credit fractions (`30/30`) and times.

**Easing:**
- `--ease: cubic-bezier(.23,1,.32,1)` for anything entering
- `--ease-io: cubic-bezier(.77,0,.175,1)` for things moving on screen (the segmented-control indicator)

## 2. Routes

| Route | Screen | Notes |
|---|---|---|
| `/` | Landing (built) | |
| `/sign-in` | Sign in pop-up | Intercepted, see below |
| `/sign-up` | Create account pop-up | Intercepted |
| `/welcome` | Finish your profile | Required after first sign-up, until student ID and programme are set |
| `/dashboard` | Dashboard | Students land here after sign-in |
| `/map` | Prerequisite map | `?module=SWE4040` selects a module |
| `/register` | Register for modules | |
| `/report` | Credit report | |
| `/admin/modules` | Admin catalogue | Admins land here after sign-in |

**Sign-in and sign-up pop-ups (one design, two ways in):**
- `app/@modal/(.)sign-in/page.tsx` and `app/@modal/(.)sign-up/page.tsx`: clicking a link from the landing page opens the pop-up over the landing page, and the URL changes to `/sign-in`.
- `app/sign-in/page.tsx` and `app/sign-up/page.tsx`: a direct visit, refresh, redirect or the return from Google renders the landing page with the same pop-up already open. There is **no separate full-page design**.
- `app/@modal/default.tsx` returns `null`. Next.js 16 needs a `default.tsx` for every parallel-route slot.
- `app/layout.tsx` takes the `modal` slot and renders it after `children`.
- Closing the pop-up uses `router.back()` when it was intercepted, and `router.push('/')` when it was opened directly.

## 3. Changes to the landing page

- Header "Sign in", the closing-section "Sign in" and the footer "Sign in" link to `/sign-in`.
- Every "Map my degree" button links to `/sign-up`.

## 4. Shared components

Install shadcn/ui and restyle each component to the tokens above. Never ship shadcn's default look.

| Need | Use |
|---|---|
| Pop-ups | shadcn `Dialog` (Radix): focus trap, Escape and click-outside to close, `aria-modal` |
| Selects | shadcn `Select`, styled as the 46px input with a chevron on the right |
| Segmented controls (map view, register filter) | shadcn `ToggleGroup`, with a sliding indicator (section 7) |
| Tags (Ready, Locked, In progress) | shadcn `Badge`, with variants `done`, `enrolled`, `ready`, `locked` |
| Skeletons | shadcn `Skeleton`, recoloured `#E9EBEE`, shimmer as in section 7 |
| Admin table | shadcn `Table` |
| Search (Ctrl K) | shadcn `Command` in a `Dialog`, searching modules and pages |
| Forms | React Hook Form + Zod (section 6) |

**App shell (`components/app/AppHeader.tsx`):**
- 72px tall, page-coloured background, 1px bottom hairline.
- 3-column grid `1fr auto 1fr`:
  - left: logo, linking to `/dashboard`
  - centre: nav pills in a white rounded group (Dashboard, Prerequisite map, Register, Credit report)
  - right: the Search button, with a `Ctrl K` key hint, and the account menu (initials avatar, name, chevron)
- The active pill is ink with white text and `aria-current="page"`. Pills **do not animate** when switching, because people click them constantly.
- Admin variant: the pills are Modules, Prerequisites, Students and Reports, plus a "Department admin" tag on the right.

## 5. Screens

### Sign in pop-up (`sign-in-modal.html`)

- **Box:** 440px wide, white, radius 24, padding 32, soft shadow.
- **Backdrop:** `rgba(21,23,28,.5)` with a 3px blur over the landing page.
- **Contents, in order:**
  - logo mark
  - heading "Sign in to CoursePath"
  - subtitle
  - **Continue with Google**
  - divider "or sign in with email"
  - Email field
  - Password field, with "Forgot password?" on the right of its label
  - full-width **Sign in** button
  - "New to CoursePath? Create an account", which switches to `/sign-up`
- Close button (36px round icon button, top right, `aria-label="Close sign in"`).
- **Pending state:** while signing in, the Sign in button shows "Signing in" with three pulsing dots, `aria-busy="true"`, and is disabled. The fields go read-only.
- **Error state:** a wrong password shows an inline error under the password field: "That email and password don't match. Try again or reset your password." Never show a toast for this.

### Create account pop-up (`sign-up-modal.html`)

- Same box.
- Heading "Map your degree". Subtitle: "Create your account first. You'll add your programme and year on the next step."
- **Sign up with Google**, then a divider, then:
  - Full name
  - USIU email
  - Password, with the hint "At least 8 characters"
- **Create account** button, then "Already have an account? Sign in".
- On success, go to `/welcome`.

### Google button (both pop-ups)

Follow Google's branding rules exactly:
- **Fill and outline:** white fill with a 1px `#747775` inside stroke.
- **Text:** `#1F1F1F`, 14px/20px medium. Use Google Sans if available, otherwise Roboto 500.
- **Padding:** 12px before the logo, 10px between logo and text, 12px after the text.
- **Shape:** pill (allowed).
- **Wording:** only "Continue with Google", "Sign in with Google" or "Sign up with Google".
- **Logo:** the reference shows a grey "G" placeholder. **Replace it with Google's official multicolour G** from https://developers.google.com/identity/branding-guidelines, unchanged in colour and size.
- **Prominence:** it must be at least as prominent as any other sign-in option.

### Finish your profile (`welcome.html`)

- **Minimal header:** logo, plus "Signed in as … Sign out".
- **Two columns:**
  - **Left (max 520px):**
    - 2-step progress bar, with "Step 2 of 2: your programme"
    - "Welcome, {firstName}." and a subtitle
    - error summary
    - Student ID field
    - Programme select
    - Year of study select
    - **Build my map** button
  - **Right:** a "Your map" preview card. Faint dashed placeholder modules, with a centred message explaining that modules appear once a programme is chosen. This is the empty state.
- **Validation display (rubric item: empty-field validation):**
  - On submit with empty fields, show a red error summary at the top. It lists each problem as a link that focuses the field.
  - Each invalid field gets the red border, the fill `#FFF7F5`, `aria-invalid="true"`, and an error message linked by `aria-describedby`.
  - Invalid fields shake once (section 7).

### Dashboard (`dashboard.html`)

Inspired by Mercury and Stripe (lead with the outcome), Stellic's degree planner (semester-by-semester plan, what-if), and Linear (a ranked focus list).

- **Heading:** "Good morning, {firstName}.", with a one-line status underneath.
- **Status card (full width):**
  - **Left:**
    - "You're on course to graduate in {term}." at 26px/600
    - one 12px bar: completed in ink, in-progress in accent, then remaining
    - a legend with 78 completed, 6 in progress, 40 to go, and "124 required" on the right
  - **Right, behind a left hairline:** "Spring 2027 registration", "Open until 15 Jan", "2 modules ready to add".
- **Your semester plan (8 columns wide):**
  - Four terms: now, next, then up to graduation.
  - A thin route line runs across the top, with a node per term: ink up to now, accent up to next, grey after.
  - Each column holds: the term name and credit count, module rows (code, tag or lock, title, plus "Needs X" for locked ones), and a dashed **Add elective** slot button.
  - The graduation term has a flag icon.
  - Header actions: **Try a what-if** (ghost button) and "Open full map".
  - Footer note: "This is a plan. Nothing is registered until you confirm it on the Register page."
- **Next steps (4 columns wide):** a ranked list with circle checkboxes:
  - Register for Spring 2027 (primary button)
  - Pick an elective (link)
  - Pass SWE3050 this semester (link)
  - Fall 2026 registration confirmed (done: green tick, struck through)
- **This week (full width):** 5 day columns with class blocks showing time and title. Today is labelled in accent, with "No classes today" when it's empty.

### Prerequisite map (`map.html`)

- **Header:** a segmented control on the right, "Whole programme" / "My critical path".
  - "My critical path" fades every module and edge that isn't on the longest remaining chain down to 14% opacity (220ms opacity transition).
- **Map card (9 columns wide):**
  - Dotted panel with four year columns of module pills, each pill 190×52 with code and title.
  - Pill styles by state:

| State | Pill style |
|---|---|
| Completed | Ink fill, white text |
| In progress | White fill, ink outline, dot on the left |
| Ready | White fill, 2.5px accent outline, soft accent halo |
| Locked | `#EEF0F2` fill, grey outline, lock icon |

  - Edges:

| Edge | Style |
|---|---|
| Into a ready module | Accent |
| Into a completed or in-progress module | Ink |
| Into a locked module | Grey dotted |
| Edges touching the selected module | Accent, 4px |

  - The selected module gets an extra accent ring.
  - Legend below the panel.
- **Selected-module panel (3 columns wide):**
  - status tag
  - code at 24px mono, title
  - Credits / Year / Offered
  - "Needs" list
  - "Opens" list
  - a one-line plan sentence
  - primary **Register for SWE3030**
- **Mermaid:** the tech stack uses Mermaid. It can approximate this with a `classDef` per state:
  - completed: `fill:#15171C,color:#fff`
  - ready: `stroke:#2440D6,stroke-width:2.5px`
  - locked: `fill:#EEF0F2,stroke:#C2C7CE`
  - `linkStyle` handles edge colours
- **Mermaid limits:** it can't do the pill shape, the halo or dotted edges into locked modules. If you need the exact look, a small custom SVG renderer driven by the same graph data is the alternative. Either way, keep `securityLevel: 'strict'`.

### Register for modules (`register.html`, `register-empty.html`)

- **List card (8 columns wide):**
  - "Find a module" search, plus an All / Ready to take / Locked segmented filter.
  - Module rows separated by hairlines. Each row shows code and title, a meta line, credits, a status tag, and an action.
  - Ready rows: **Add** (primary), which becomes **Added** (ghost, with a tick) once selected.
  - Locked rows: a disabled **Add** and a "Needs …" hint.
- **Blocked attempt (business-rule validation):**
  - If a student tries a locked module, the row turns danger-tinted.
  - It shows "SWE4040 needs SWE3030 first." plus a next step.
- **Selection panel (4 columns wide):**
  - Credit count ("6 of 18 credits").
  - One section per selected module, each with a remove button and a **Section** select.
  - An empty section select on submit shows "Choose a section for SWE3040." (empty-field validation).
  - **Confirm registration**, with the hint "You can change this until registration closes."
- **Empty state:** a small route graphic, "Nothing selected yet", an explanation, and a disabled Confirm button.

### Credit report (`report.html`)

This is the rubric's reports item.

- **Header actions:** "Updated {date}", **Print** (ghost), **Export PDF** (primary, `@react-pdf/renderer`).
- **Progress to graduation:** a 220px ring (ink completed, accent in progress, grey track) with "78 of 124 credits" in the middle. Beside it, Completed / In progress / Remaining figures, then the expected graduation sentence.
- **By requirement:** Core, Mathematics, General education and Electives. Each has a label, a mono `x / y`, and an 8px bar. Electives at 0 says "None taken yet."
- **Credits by semester:** a Recharts bar chart.
  - Ink bars, radius 6 on top, value labels above.
  - The in-progress term uses a hatched accent fill.
  - Gridlines at 0/6/12/18, and a legend.
- **Next on your route:** hairline list of code and title, with a tag and the earliest term.

### Admin: modules (`admin.html`)

- **Header actions:** **Import CSV** (ghost), **Add module** (primary).
- **Table card (8 columns wide):**
  - search, plus a year filter
  - columns: Code, Title, Credits, Year, Prerequisites (mono chips), and an edit icon button
  - the row being edited is tinted `#EEF1FD`
  - pagination footer: "Showing 10 of 14 modules", Previous / Next
- **Edit panel (4 columns wide):**
  - Module code (read-only), Title, Credits and Year.
  - Prerequisites as removable chips, plus an "Add a prerequisite" select.
- **Loop check:** if a new prerequisite creates a cycle (Kahn's algorithm, section 8):
  - the offending chip turns red
  - a red panel says "This would create a loop", shows a small loop diagram and a plain-language explanation
  - **Save changes** stays disabled until the loop is removed
- **Motion:** the admin screen follows the motion plan, so no motion beyond shadcn defaults. The skeleton swaps straight to content.

## 6. Validation (React Hook Form + Zod)

| Form | Rules and messages |
|---|---|
| Sign in | email required and valid ("Enter your email."); password required ("Enter your password.") |
| Sign up | name required ("Enter your full name."); email required, valid, ends `@usiu.ac.ke` ("Use your USIU email."); password at least 8 ("Use at least 8 characters.") |
| Welcome | student ID required ("Enter your student ID. You'll find it on your student card."); programme required ("Choose your programme."); year required |
| Register | each selected module needs a section ("Choose a section for {code}."); total credits ≤ 18 |
| Admin edit | code, title and credits required; credits 1 to 6; prerequisites must not create a cycle |

**How errors display:**
- Inline under the field, `#A82E17`, with an alert icon.
- Forms with more than one field also get an error summary at the top that links to each field.
- Validate on submit, then on change once a field has been touched.

## 7. Motion (Emil Kowalski's rules, plus the project motion plan)

| Where | Motion |
|---|---|
| Buttons, icon buttons | `scale(.97)` on press (`.94` for icon buttons), 160ms `--ease` |
| Hover effects | Only inside `@media (hover:hover) and (pointer:fine)` |
| Pop-up open | Backdrop fades in over 200ms; box goes from `opacity 0, scale(.96)` to its final state in 220ms `--ease`, origin centre. Close faster, about 150ms. |
| Skeleton → content | Each top-level card fades in from `blur(4px)`, 240ms `--ease`, 45ms stagger |
| Skeleton shimmer | A light gradient moves across with `transform: translateX`, 1.5s linear, only while loading |
| Dashboard and report bars | Grow once from the left (`scaleX`), 560ms `--ease`, small stagger |
| Report ring | Arcs draw once (`stroke-dasharray` from 0), 700ms; in-progress arc follows after a delay |
| Report chart bars | Grow once from the bottom (`scaleY`), 520ms, 40ms stagger |
| Segmented-control indicator | Slides with `transform`, 240ms `--ease-io`; text colour 200ms |
| Map critical-path view | Opacity transition, 220ms |
| Invalid fields on submit | Shake once: 360ms, ±5px, settling |
| Nav pills, route changes | No animation |

**Reduced motion:** in `prefers-reduced-motion: reduce`:
- no shimmer, shake or blur
- the indicator jumps instead of sliding
- the skeleton-to-content swap is a 200ms opacity fade
- the pop-up only fades

Nothing loops forever except the skeleton shimmer, and only while data loads. The map "beams" in the tech-stack plan are the other allowed loop.

## 8. Data and logic

Keep these behind functions in `lib/data.ts` so the Drizzle/Postgres versions can replace the sample ones:

- **Module state for a student:**
  - `completed`: a passed enrolment
  - `enrolled`: enrolled this term
  - `ready`: every prerequisite completed, and not taken
  - `locked`: otherwise
- **Prerequisite chain:** recursive CTE (`WITH RECURSIVE`) in the database. In sample mode, a simple graph walk.
- **Levels and critical path:** topological sort (Kahn's algorithm) over the prerequisite graph. Use the same pass to detect cycles for the admin loop check.
- **Credits:** sum of completed module credits, compared with programme requirements by category.
- **Auth (later, Better Auth):**
  - email/password, plus the Google social provider
  - after sign-in, admins go to `/admin/modules`
  - students with an incomplete profile go to `/welcome`, everyone else to `/dashboard`
- **Protected routes:** redirect to `/sign-in?next=…`.

## 9. Sample data (match the reference pages)

- **Student:** Wanjiru Kamau, ID 667812, `wkamau@usiu.ac.ke`, BSc Software Engineering, Year 3. Admin: Achieng Odhiambo.
- **Credits:** 78 completed, 6 in progress, 124 required.
  - **By year:** 30/30, 30/30, 18/32, 0/32.
  - **By category:** Core 42/75, Mathematics 12/15, General education 24/25, Electives 0/9.
  - **By semester:** Fall 24 15, Spring 25 15, Summer 25 6, Fall 25 15, Spring 26 15, Summer 26 12, Fall 26 6 (in progress).

| Code | Title | Year | Prerequisites | Student state |
|---|---|---|---|---|
| SWE1010 | Introduction to Programming | 1 | none | completed |
| SWE1020 | Computing Fundamentals | 1 | none | completed |
| MTH1109 | Calculus I | 1 | none | completed |
| SWE2020 | Object-Oriented Programming | 2 | SWE1010 | completed |
| SWE2030 | Data Structures | 2 | SWE1010, SWE1020 | completed |
| MTH2210 | Discrete Mathematics | 2 | MTH1109 | completed |
| SWE3030 | Software Engineering Methods | 3 | SWE2020, MTH2210 | ready |
| SWE3040 | Web Application Development | 3 | SWE2020 | ready |
| SWE3050 | Database Systems | 3 | SWE2030 | enrolled (Mon & Wed 10:00) |
| SWE3060 | Human-Computer Interaction | 3 | SWE2020 | enrolled (Tue & Thu 14:00) |
| SWE4040 | Software Architecture | 4 | SWE3030 | locked |
| SWE4050 | Cloud Computing | 4 | SWE3050 | locked |
| SWE4060 | DevOps Practice | 4 | SWE4050 | locked (admin loop example) |
| SWE4900 | Final Project | 4 | SWE4040, SWE3050 | locked |

All modules are 3 credits. The critical path is SWE1010, MTH1109, SWE2020, MTH2210, SWE3030, SWE4040, SWE4900.

## 10. Accessibility

- Real `<button>`, `<a href>`, `<label for>` and `<fieldset>` everywhere. Icon-only buttons get an `aria-label`.
- Loading regions get `aria-busy="true"`, plus a visually hidden `role="status"` line ("Loading your dashboard", then "Dashboard loaded").
- Charts, the ring and the maps get `role="img"` and a full-sentence `aria-label`, as in the reference pages.
- **Contrast:**
  - body and hint text is at least 4.5:1 (the hint colour `#5B606A` passes)
  - text on the accent background is white
  - don't lighten error or hint text
- Focus ring: 3px accent outline, 3px offset. Text selection is the accent with white text.
- The segmented controls use `aria-pressed` (or `ToggleGroup` with `role="radiogroup"`).

## 11. Acceptance checks

- [ ] Every screen matches its reference page at 1440px and works at 390px with no sideways scrolling.
- [ ] Clicking Sign in from the landing page opens the pop-up and the URL becomes `/sign-in`. Refreshing shows the same pop-up over the landing page.
- [ ] Escape and clicking outside close the pop-up, and focus returns to the button that opened it.
- [ ] Submitting `/welcome` and Register with empty fields shows the summary and inline errors from section 6.
- [ ] Every data screen shows its skeleton while loading, then swaps in as described in section 7.
- [ ] The map's critical-path toggle and Register's filter work.
- [ ] The admin loop check blocks saving SWE3050 with SWE4060 as a prerequisite.
- [ ] Reduced motion behaves as in section 7.
- [ ] The Google button uses the official G and follows Google's rules.
- [ ] Commits have no AI co-author or contributor lines.

## Licensing note

If you swap the nav pills for Rare UI's `gooey-nav`, or the credit numbers for `animated-counter`, add a visible link to https://rareui.com (footer or README) and keep the copyright notices in the copied files.
