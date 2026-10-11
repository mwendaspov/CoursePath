-- CoursePath integrity rules that a column type or CHECK can't express.
-- Applied by `npm run db:migrate` after 0000_init.sql.
-- Error code P0001 + DETAIL = machine-readable reason; MESSAGE is safe to show to students.

-- ─── Roles on the Better Auth user table ────────────────────────────────────
UPDATE "user" SET "role" = 'student' WHERE "role" IS NULL;
--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "role" SET DEFAULT 'student';
--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "role" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_role_valid" CHECK ("role" IN ('student', 'admin'));
--> statement-breakpoint

-- A student profile can only belong to a user whose role is 'student'.
CREATE OR REPLACE FUNCTION check_student_role() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "user" u WHERE u.id = NEW.user_id AND u.role = 'student') THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', DETAIL = 'not_a_student',
      MESSAGE = 'Only student accounts can have a student profile.';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER students_role_check BEFORE INSERT OR UPDATE OF user_id ON students
FOR EACH ROW EXECUTE FUNCTION check_student_role();
--> statement-breakpoint

-- ─── Helpers ────────────────────────────────────────────────────────────────

-- SWE3030 → "SWE 3030", the way the advising form writes codes.
CREATE OR REPLACE FUNCTION display_code(p_code text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT regexp_replace(p_code, '^([A-Z]{3})([0-9]{4})$', '\1 \2')
$$;
--> statement-breakpoint

-- Every module a student has passed, with their best grade rank.
-- Sources: graded enrolments in CoursePath, and prior credits entered at onboarding.
CREATE OR REPLACE FUNCTION student_passed_modules(p_student uuid)
RETURNS TABLE (module_id integer, best_rank smallint)
LANGUAGE sql STABLE AS $$
  SELECT x.module_id, max(x.rank)::smallint
  FROM (
    SELECT s.module_id, g.rank
    FROM enrollments e
    JOIN sections s ON s.id = e.section_id
    JOIN grades g ON g.code = e.grade
    WHERE e.student_id = p_student AND g.is_pass
    UNION ALL
    SELECT pc.module_id, g.rank
    FROM prior_credits pc
    JOIN grades g ON g.code = pc.grade
    WHERE pc.student_id = p_student AND g.is_pass
  ) x
  GROUP BY x.module_id
$$;
--> statement-breakpoint

CREATE OR REPLACE FUNCTION student_units_completed(p_student uuid) RETURNS integer
LANGUAGE sql STABLE AS $$
  SELECT coalesce(sum(m.credits), 0)::integer
  FROM student_passed_modules(p_student) p
  JOIN modules m ON m.id = p.module_id
$$;
--> statement-breakpoint

-- Freshman / Sophomore / Junior / Senior, from units completed. Never stored.
CREATE OR REPLACE FUNCTION student_class_level(p_student uuid) RETURNS text
LANGUAGE sql STABLE AS $$
  SELECT cl.name FROM class_levels cl
  WHERE cl.min_units <= student_units_completed(p_student)
  ORDER BY cl.min_units DESC
  LIMIT 1
$$;
--> statement-breakpoint

-- Why a student can't take a module yet. No rows means the module is open to them.
-- Used by the app (locked reasons on the map and Register page) and by the trigger below,
-- so the rules live in one place.
CREATE OR REPLACE FUNCTION module_blockers(p_student uuid, p_module integer)
RETURNS TABLE (reason text, message text)
LANGUAGE sql STABLE AS $$
  WITH passed AS (SELECT * FROM student_passed_modules(p_student)),
       m AS (SELECT * FROM modules WHERE id = p_module),
       units AS (SELECT student_units_completed(p_student) AS n)

  SELECT 'already_passed', format('You''ve already passed %s.', display_code(m.code))
  FROM m WHERE EXISTS (SELECT 1 FROM passed WHERE passed.module_id = m.id)

  UNION ALL
  SELECT CASE WHEN pa.module_id IS NULL THEN 'missing_prerequisite' ELSE 'grade_too_low' END,
         CASE WHEN p.min_grade IS NULL
              THEN format('%s needs %s first.', display_code(m.code), display_code(pm.code))
              ELSE format('%s needs a %s or better in %s.', display_code(m.code), p.min_grade, display_code(pm.code))
         END
  FROM m
  JOIN prerequisites p ON p.module_id = m.id
  JOIN modules pm ON pm.id = p.prerequisite_module_id
  LEFT JOIN grades mg ON mg.code = p.min_grade
  LEFT JOIN passed pa ON pa.module_id = p.prerequisite_module_id
  WHERE pa.module_id IS NULL OR (mg.rank IS NOT NULL AND pa.best_rank < mg.rank)

  UNION ALL
  SELECT 'placement',
         format('%s needs a pass in the %s placement exam or %s first.',
                display_code(m.code), pt.subject, display_code(pt.remedial_course_code))
  FROM m
  JOIN placement_tests pt ON pt.id = m.placement_test_id
  WHERE NOT EXISTS (
    SELECT 1 FROM student_placements sp
    WHERE sp.student_id = p_student AND sp.placement_test_id = pt.id
  )

  UNION ALL
  SELECT 'class_standing',
         format('%s needs %s standing (%s+ units). You have %s.',
                display_code(m.code), cl.name, cl.min_units, units.n)
  FROM m
  JOIN class_levels cl ON cl.id = m.min_class_level_id
  CROSS JOIN units
  WHERE units.n < cl.min_units

  UNION ALL
  SELECT 'attempt_limit',
         format('You''ve taken %s twice. A third attempt needs the academic dean''s approval.', display_code(m.code))
  FROM m
  WHERE NOT EXISTS (SELECT 1 FROM passed WHERE passed.module_id = m.id)
    AND (
      (SELECT count(*) FROM enrollments e JOIN sections s ON s.id = e.section_id
        WHERE e.student_id = p_student AND s.module_id = m.id AND e.grade IS NOT NULL)
      + (SELECT count(*) FROM prior_credits pc WHERE pc.student_id = p_student AND pc.module_id = m.id)
    ) >= 2
$$;
--> statement-breakpoint

-- ─── No prerequisite loops ──────────────────────────────────────────────────
-- Adding "M needs P" closes a loop if P already (directly or indirectly) needs M.
-- The admin screen runs Kahn's algorithm first for a friendly message; this is the backstop.
CREATE OR REPLACE FUNCTION prevent_prerequisite_cycle() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_module text;
  v_prereq text;
BEGIN
  -- A module listing itself is left to the prerequisites_not_self CHECK, which names the problem better.
  IF NEW.module_id = NEW.prerequisite_module_id THEN
    RETURN NEW;
  END IF;
  IF EXISTS (
    WITH RECURSIVE chain(module_id) AS (
      SELECT NEW.prerequisite_module_id
      UNION
      SELECT p.prerequisite_module_id
      FROM prerequisites p
      JOIN chain c ON p.module_id = c.module_id
    )
    SELECT 1 FROM chain WHERE module_id = NEW.module_id
  ) THEN
    SELECT code INTO v_module FROM modules WHERE id = NEW.module_id;
    SELECT code INTO v_prereq FROM modules WHERE id = NEW.prerequisite_module_id;
    RAISE EXCEPTION USING ERRCODE = 'P0001', DETAIL = 'prerequisite_loop',
      MESSAGE = format('This would create a loop: %s already depends on %s.',
                       display_code(v_prereq), display_code(v_module));
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER prerequisites_no_cycle
BEFORE INSERT OR UPDATE OF module_id, prerequisite_module_id ON prerequisites
FOR EACH ROW EXECUTE FUNCTION prevent_prerequisite_cycle();
--> statement-breakpoint

-- ─── Registration rules ─────────────────────────────────────────────────────
-- Runs when a student registers (status 'registered', no grade yet).
-- Posting a grade or back-filling history with a grade doesn't fire it.
CREATE OR REPLACE FUNCTION enforce_registration_rules() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_section sections%ROWTYPE;
  v_term terms%ROWTYPE;
  v_code text;
  v_reason text;
  v_message text;
  v_taken integer;
BEGIN
  SELECT * INTO v_section FROM sections WHERE id = NEW.section_id;
  SELECT * INTO v_term FROM terms WHERE id = v_section.term_id;
  SELECT code INTO v_code FROM modules WHERE id = v_section.module_id;

  IF current_date NOT BETWEEN v_term.registration_opens_on AND v_term.registration_closes_on THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', DETAIL = 'registration_closed',
      MESSAGE = format('Registration for %s %s isn''t open.', initcap(v_term.season::text), v_term.year);
  END IF;

  IF EXISTS (
    SELECT 1 FROM enrollments e
    JOIN sections s ON s.id = e.section_id
    WHERE e.student_id = NEW.student_id
      AND s.module_id = v_section.module_id
      AND e.status = 'registered'
      AND e.grade IS NULL
      AND e.id <> NEW.id
  ) THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', DETAIL = 'already_registered',
      MESSAGE = format('You''re already registered for %s.', display_code(v_code));
  END IF;

  SELECT b.reason, b.message INTO v_reason, v_message
  FROM module_blockers(NEW.student_id, v_section.module_id) b
  LIMIT 1;
  IF FOUND THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', DETAIL = v_reason, MESSAGE = v_message;
  END IF;

  SELECT count(*) INTO v_taken FROM enrollments
  WHERE section_id = NEW.section_id AND status = 'registered' AND id <> NEW.id;
  IF v_taken >= v_section.capacity THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', DETAIL = 'section_full',
      MESSAGE = format('Section %s of %s is full.', v_section.code, display_code(v_code));
  END IF;

  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER enrollments_registration_rules
BEFORE INSERT OR UPDATE OF section_id, status ON enrollments
FOR EACH ROW
WHEN (NEW.status = 'registered' AND NEW.grade IS NULL)
EXECUTE FUNCTION enforce_registration_rules();
--> statement-breakpoint

-- ─── Row Level Security ─────────────────────────────────────────────────────
-- The app talks to Postgres as the table owner, which bypasses RLS.
-- Turning RLS on with no policies means Supabase's public Data API (anon key) can read nothing.
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;
