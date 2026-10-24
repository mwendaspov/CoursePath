# CoursePath

A degree-planning app for USIU-Africa's BSc Software Engineering (SWE UG23 catalogue). Students see which modules they've done, which are open to them and which are locked behind prerequisites, then register for the next term. Department admins manage the module catalogue, terms and sections.

Built with Next.js 16, React 19, Tailwind CSS 4, Drizzle ORM on PostgreSQL (Supabase) and Better Auth.

## Run it locally

1. Install: `npm install`
2. Copy `.env.example` to `.env` and fill it in (Supabase connection strings and a Better Auth secret; Google is optional).
3. Set up the database:

   ```bash
   npm run db:migrate        # tables, triggers, functions, row-level security
   npm run db:seed           # the SWE UG23 catalogue
   npm run db:demo-accounts  # a demo student and a demo admin
   npm run db:check          # 34 database checks; all should pass
   ```

4. Start the app: `npm run dev`, then open http://localhost:3000.

## Demo accounts

Both use the password `routeplanner`.

| Account | Email | Lands on |
| --- | --- | --- |
| Student, Wanjiru Kamau (667812), a Junior | wkamau@usiu.ac.ke | Dashboard |
| Department admin, Achieng Odhiambo | aodhiambo@usiu.ac.ke | Admin catalogue |

New students sign up with a `@usiu.ac.ke` email, then record what they've already passed on `/welcome`.

## Sign-in

- Email and password, limited to `@usiu.ac.ke` addresses.
- Google, once `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set. Create a Web OAuth client in Google Cloud Console with the redirect URI `http://localhost:3000/api/auth/callback/google` (plus the live site's). Only USIU Google accounts are accepted.
- To make someone an admin, they sign up first, then run `npm run auth:make-admin -- their.email@usiu.ac.ke`.
- **Forgot password** emails a link that works once, for an hour. Set `RESEND_API_KEY` and `EMAIL_FROM` to send real emails through [Resend](https://resend.com); until then the link is printed in the terminal running `npm run dev`.
- An admin can also give a student a temporary password from **Admin → Students**.

## Admin pages

- **Modules, Terms, Sections:** the catalogue and the timetable.
- **Prerequisites:** every "module needs module" link and the grade it needs. New links are checked for loops.
- **Students:** each account's class level, progress by requirement, placements and registrations.
- **Reports:** students by class level, and next term's demand for each module against the seats offered, with a CSV download.

## Hosting (Vercel)

1. On vercel.com, **Add New → Project** and import `mwendaspov/CoursePath`. Vercel detects Next.js; keep the defaults.
2. Under **Environment Variables**, paste the contents of `.env`, then set `BETTER_AUTH_URL` to the site's address (for example `https://coursepath.vercel.app`).
3. Deploy. Every merge into `main` redeploys.

`vercel.json` runs the app in Frankfurt (`fra1`), next to the Supabase database in `eu-central-1`. If Google sign-in is on, add `https://<your-site>/api/auth/callback/google` as a redirect URI in Google Cloud Console.

## Database rules

- Never use `drizzle-kit push`. Change `lib/db/schema.ts`, then run `npm run db:generate` and `npm run db:migrate`. `drizzle/0001_integrity.sql` holds triggers that push would skip.
- After changing Better Auth plugins in `lib/better-auth.ts`, run `npm run auth:generate` first.
- `lib/db/*` and `lib/data.ts` are server-only.

## Docs

- `docs/database/DATABASE_DESIGN.md`: ERD, normalisation and data dictionary
- `docs/database/NORMALIZATION.md`: 1NF to 3NF explained with CoursePath's tables
- `docs/design/APP_HANDOFF.md`: screen designs and behaviour
