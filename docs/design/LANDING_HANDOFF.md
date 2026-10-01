# CoursePath landing page: handoff to Claude Code

Two files go together:

- `coursepath-landing-reference.html`: the approved design as one static page. Open it in Chrome or Edge to see the layout and every scroll animation. It is the visual source of truth, not production code.
- `LANDING_HANDOFF.md`: this brief.

Both live in the project at `docs/design/`. Open the project folder in VS Code and paste the prompt below into Claude Code.

---

## Prompt to paste into Claude Code

> Set up a new Next.js app in this folder (App Router, TypeScript, Tailwind, ESLint, no `src/` directory) and keep the existing `docs/` folder. If `create-next-app` refuses because the folder isn't empty, create the app in a temporary folder and move it in. Then install `gsap @gsap/react motion`.
>
> Then build the CoursePath landing page at `app/page.tsx` from `docs/design/coursepath-landing-reference.html`. Read `docs/design/LANDING_HANDOFF.md` first and follow it exactly: tokens, fonts, section components, motion spec, and acceptance checks. Match the reference visually at 1440px and 390px wide. Use GSAP + ScrollTrigger via `@gsap/react` for the scroll animations (landing page only). Keep the copy exactly as in the reference.
>
> Do not add yourself as a co-author or contributor on any commit.

---

## 1. Design tokens

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F3F4F1` | Page background |
| `--ink` | `#15171C` | Headlines, body ink, dark tile |
| `--ink-2` | `#4A4F59` | Body copy |
| `--ink-3` | `#6B707A` | Captions, locked labels |
| `--line` | `#D3D6DB` / `#DCDFE3` | Untaken route lines, hairlines |
| `--card` | `#FFFFFF` / `#FBFBFA` | Cards, dotted panels |
| `--accent` | `#2440D6` | The one accent: CTAs, "ready" nodes, critical path, footer |
| `--danger` | `#C2361C` (border) / `#A82E17` (text) | Registration error, loop warning only |

Radii: buttons are full pill, cards 28px, inputs 14px. Keep this rule everywhere.

Easing: `--ease: cubic-bezier(.23,1,.32,1)` (UI), `--ease-io: cubic-bezier(.77,0,.175,1)` (line drawing).

## 2. Fonts (`app/fonts.ts`)

```ts
import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono } from "next/font/google";
export const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["500","600","700"], variable: "--font-display" });
export const body = Instrument_Sans({ subsets: ["latin"], weight: ["400","500","600"], variable: "--font-body" });
export const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["500","600"], variable: "--font-mono" });
```

- Display (headlines, wordmark): Bricolage Grotesque 700, letter-spacing -0.03em to -0.04em.
- Body: Instrument Sans.
- Mono: only for module codes (SWE3030) and "Level 1-4" labels.

## 3. Sections → components (`components/landing/`)

| # | Component | Notes |
|---|---|---|
| 1 | `SiteHeader` | Sticky, 76px. 3-column grid `1fr auto 1fr`: uppercase links left, logo centred, Sign in + "Map my degree" pill right. Hairline shadow fades in after 160px of scroll. Mobile: links hidden, logo left, CTA right. |
| 2 | `Hero` | Split 5/6 columns. Headline "Every prerequisite, on one map." Route map SVG in a dotted panel with legend. |
| 3 | `ProblemStatement` | One large sentence, each word wrapped in a span; last six words in accent. |
| 4 | `Untangle` | The pinned scroll story. 2800px tall wrapper, sticky stage. Copy left (3 captions + progress rail), SVG right. |
| 5 | `FeatureBento` | 12-col grid, 4 tiles: 7/5 then 5/7. Accent tile, white form tile, dark report tile, dotted loop tile. |
| 6 | `ClosingCta` | "Graduate on the route you planned." Faint accent route line behind. |
| 7 | `SiteFooter` | Full-height accent block. Edge-to-edge SVG wordmark, 3-column links row, 3-column legal row. |

Lift the SVG markup (hero map, untangle map, tile illustrations, logo mark) straight from the reference file. Coordinates and node positions are final.

## 4. Motion spec

All scroll animation uses GSAP ScrollTrigger inside `useGSAP()`. Wrap everything in `gsap.matchMedia()` with `(prefers-reduced-motion: no-preference)` so reduced-motion users get the finished, static state. Animate transform, opacity, clip-path and stroke-dashoffset only.

| Where | Effect | How |
|---|---|---|
| Hero (on load) | Headline, subtext, CTAs rise 16px with 6px blur clearing, 90ms stagger. Route lines draw, then nodes pop from scale 0.9. "Ready" node last. | Plain timeline, no ScrollTrigger. ~800ms total, ease `--ease`. Lines use `pathLength="1"` + dashoffset 1 → 0. |
| Header | Bottom hairline fades in | ScrollTrigger `start: 0, end: 160, scrub: true` on box-shadow. |
| Problem statement | Each word goes from 14% to 100% opacity as you read down | One scrubbed timeline, `stagger` across word spans, `start: "top 75%"`, `end: "bottom 45%"`. |
| Untangle (the hero moment) | Tangle fades + blurs out; 10 nodes slide from scattered positions to their levels; clean lines draw in 3 waves; level labels fade up; critical path draws in accent last. Captions swap 1 → 2 → 3; rail fills 0 → 100%. | `pin` the stage, `start: "top top"`, `end: "+=2000"`, `scrub: 1`. One timeline with labels in this order: tangle out (24-46%), nodes settle (26-60%), lines wave 1/2/3 (50-80%), labels (82-92%), critical path (80-94%). Scattered offsets per node are in the reference as `--fx` / `--fy`. |
| Bento tiles | Clip-path wipe up from 16% inset + 48px rise | ScrollTrigger per tile, `start: "top 90%"`, `end: "top 55%"`, scrub. |
| Closing CTA | Background route line draws | Scrubbed dashoffset while section crosses the viewport. |
| Footer wordmark | Rises out of a clip as footer enters. On hover, a left-to-right wipe turns it from white to ink. | Scroll: clip-path `inset(0 0 100% 0)` → `0`, plus translateY 40% → 0. Hover: pure CSS, a second copy clipped `inset(0 100% 0 0)` → `0`, 600ms, gated by `@media (hover:hover)`. |
| Buttons | Press scales to 0.97; arrow nudges 3px on hover | CSS only. |

Rule from the motion plan: nothing loops forever on this page.

## 5. Accessibility

- Every map SVG keeps its `role="img"` and descriptive `aria-label` from the reference.
- The registration demo uses a real `<label>`, `aria-invalid` and `aria-describedby` on the error text.
- Selection colour, focus ring (3px accent, 3px offset) and scrollbar are themed. Keep them.
- Footer text is `#D3D9FA` or brighter on the accent background for 4.5:1 contrast. Don't lower it.

## 6. Placeholders to fill

- Footer "Source code" → `[YOUR REPO URL]`
- Footer "Contact us" → `mailto:[YOUR EMAIL]`
- Credit report tile is a sample layout; swap for a real screenshot once the report page exists.
- Add `https://rareui.com` back to the footer once `gooey-nav` or `animated-counter` are installed (licence requirement).

## 7. Acceptance checks

- [ ] Matches the reference at 1440px and 390px, no horizontal scroll.
- [ ] Untangle section pins at the top of the viewport and unpins cleanly into Features.
- [ ] With reduced motion on, every section shows its finished state.
- [ ] Lighthouse: LCP under 2.5s, CLS under 0.1.
- [ ] No `window.addEventListener("scroll")`; ScrollTriggers are cleaned up by `useGSAP`.
- [ ] Commits carry no AI co-author or contributor lines.
