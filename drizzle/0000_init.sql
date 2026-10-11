CREATE TYPE "public"."enrollment_status" AS ENUM('registered', 'withdrawn');--> statement-breakpoint
CREATE TYPE "public"."placement_method" AS ENUM('exam', 'remedial_course');--> statement-breakpoint
CREATE TYPE "public"."season" AS ENUM('fall', 'spring', 'summer');--> statement-breakpoint
CREATE TABLE "class_levels" (
	"id" smallint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "class_levels_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 32767 START WITH 1 CACHE 1),
	"code" text NOT NULL,
	"name" text NOT NULL,
	"min_units" smallint NOT NULL,
	CONSTRAINT "class_levels_code_unique" UNIQUE("code"),
	CONSTRAINT "class_levels_min_units_unique" UNIQUE("min_units"),
	CONSTRAINT "class_levels_min_units_non_negative" CHECK ("class_levels"."min_units" >= 0)
);
--> statement-breakpoint
CREATE TABLE "enrollments" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "enrollments_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"student_id" uuid NOT NULL,
	"section_id" integer NOT NULL,
	"status" "enrollment_status" DEFAULT 'registered' NOT NULL,
	"grade" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "enrollments_student_section_key" UNIQUE("student_id","section_id"),
	CONSTRAINT "enrollments_withdrawn_has_no_grade" CHECK ("enrollments"."status" = 'registered' OR "enrollments"."grade" IS NULL)
);
--> statement-breakpoint
CREATE TABLE "grades" (
	"code" text PRIMARY KEY NOT NULL,
	"rank" smallint NOT NULL,
	"points" numeric(3, 2) NOT NULL,
	"is_pass" boolean NOT NULL,
	CONSTRAINT "grades_rank_unique" UNIQUE("rank"),
	CONSTRAINT "grades_points_range" CHECK ("grades"."points" BETWEEN 0 AND 4)
);
--> statement-breakpoint
CREATE TABLE "modules" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "modules_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"code" text NOT NULL,
	"title" text NOT NULL,
	"credits" smallint NOT NULL,
	"placement_test_id" smallint,
	"min_class_level_id" smallint,
	CONSTRAINT "modules_code_unique" UNIQUE("code"),
	CONSTRAINT "modules_code_format" CHECK ("modules"."code" ~ '^[A-Z]{3}[0-9]{4}$'),
	CONSTRAINT "modules_credits_range" CHECK ("modules"."credits" BETWEEN 1 AND 6),
	CONSTRAINT "modules_title_not_blank" CHECK (length(trim("modules"."title")) > 0)
);
--> statement-breakpoint
CREATE TABLE "placement_tests" (
	"id" smallint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "placement_tests_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 32767 START WITH 1 CACHE 1),
	"subject" text NOT NULL,
	"name" text NOT NULL,
	"remedial_course_code" text NOT NULL,
	CONSTRAINT "placement_tests_subject_unique" UNIQUE("subject")
);
--> statement-breakpoint
CREATE TABLE "planned_modules" (
	"student_id" uuid NOT NULL,
	"module_id" integer NOT NULL,
	"term_id" integer NOT NULL,
	CONSTRAINT "planned_modules_student_id_module_id_pk" PRIMARY KEY("student_id","module_id")
);
--> statement-breakpoint
CREATE TABLE "prerequisites" (
	"module_id" integer NOT NULL,
	"prerequisite_module_id" integer NOT NULL,
	"min_grade" text,
	CONSTRAINT "prerequisites_module_id_prerequisite_module_id_pk" PRIMARY KEY("module_id","prerequisite_module_id"),
	CONSTRAINT "prerequisites_not_self" CHECK ("prerequisites"."module_id" <> "prerequisites"."prerequisite_module_id")
);
--> statement-breakpoint
CREATE TABLE "prior_credits" (
	"student_id" uuid NOT NULL,
	"module_id" integer NOT NULL,
	"grade" text NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "prior_credits_student_id_module_id_pk" PRIMARY KEY("student_id","module_id")
);
--> statement-breakpoint
CREATE TABLE "programme_modules" (
	"programme_id" integer NOT NULL,
	"module_id" integer NOT NULL,
	"category_id" smallint NOT NULL,
	"is_required" boolean NOT NULL,
	"recommended_year" smallint NOT NULL,
	"recommended_semester" smallint NOT NULL,
	CONSTRAINT "programme_modules_programme_id_module_id_pk" PRIMARY KEY("programme_id","module_id"),
	CONSTRAINT "programme_modules_year_range" CHECK ("programme_modules"."recommended_year" BETWEEN 1 AND 4),
	CONSTRAINT "programme_modules_semester_range" CHECK ("programme_modules"."recommended_semester" BETWEEN 1 AND 3)
);
--> statement-breakpoint
CREATE TABLE "programme_requirements" (
	"programme_id" integer NOT NULL,
	"category_id" smallint NOT NULL,
	"credits_required" smallint NOT NULL,
	CONSTRAINT "programme_requirements_programme_id_category_id_pk" PRIMARY KEY("programme_id","category_id"),
	CONSTRAINT "programme_requirements_credits_positive" CHECK ("programme_requirements"."credits_required" > 0)
);
--> statement-breakpoint
CREATE TABLE "programmes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "programmes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"code" text NOT NULL,
	"name" text NOT NULL,
	"catalog_label" text NOT NULL,
	CONSTRAINT "programmes_code_unique" UNIQUE("code"),
	CONSTRAINT "programmes_code_format" CHECK ("programmes"."code" ~ '^[A-Z0-9-]{2,16}$')
);
--> statement-breakpoint
CREATE TABLE "requirement_categories" (
	"id" smallint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "requirement_categories_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 32767 START WITH 1 CACHE 1),
	"code" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "requirement_categories_code_unique" UNIQUE("code"),
	CONSTRAINT "requirement_categories_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "section_meetings" (
	"section_id" integer NOT NULL,
	"weekday" smallint NOT NULL,
	"starts_at" time NOT NULL,
	"ends_at" time NOT NULL,
	"room" text,
	CONSTRAINT "section_meetings_section_id_weekday_starts_at_pk" PRIMARY KEY("section_id","weekday","starts_at"),
	CONSTRAINT "section_meetings_weekday_range" CHECK ("section_meetings"."weekday" BETWEEN 1 AND 7),
	CONSTRAINT "section_meetings_time_order" CHECK ("section_meetings"."ends_at" > "section_meetings"."starts_at")
);
--> statement-breakpoint
CREATE TABLE "sections" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sections_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"module_id" integer NOT NULL,
	"term_id" integer NOT NULL,
	"code" text NOT NULL,
	"capacity" smallint DEFAULT 40 NOT NULL,
	"instructor" text,
	CONSTRAINT "sections_module_term_code_key" UNIQUE("module_id","term_id","code"),
	CONSTRAINT "sections_capacity_positive" CHECK ("sections"."capacity" > 0),
	CONSTRAINT "sections_code_format" CHECK ("sections"."code" ~ '^[A-Z]{1,2}[0-9]?$')
);
--> statement-breakpoint
CREATE TABLE "student_placements" (
	"student_id" uuid NOT NULL,
	"placement_test_id" smallint NOT NULL,
	"method" "placement_method" NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "student_placements_student_id_placement_test_id_pk" PRIMARY KEY("student_id","placement_test_id")
);
--> statement-breakpoint
CREATE TABLE "students" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"student_number" text NOT NULL,
	"programme_id" integer NOT NULL,
	CONSTRAINT "students_student_number_unique" UNIQUE("student_number"),
	CONSTRAINT "students_number_format" CHECK ("students"."student_number" ~ '^[0-9]{6}$')
);
--> statement-breakpoint
CREATE TABLE "terms" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "terms_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"season" "season" NOT NULL,
	"year" smallint NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	"registration_opens_on" date NOT NULL,
	"registration_closes_on" date NOT NULL,
	CONSTRAINT "terms_season_year_key" UNIQUE("season","year"),
	CONSTRAINT "terms_dates_order" CHECK ("terms"."ends_on" > "terms"."starts_on"),
	CONSTRAINT "terms_registration_order" CHECK ("terms"."registration_closes_on" >= "terms"."registration_opens_on"),
	CONSTRAINT "terms_year_range" CHECK ("terms"."year" BETWEEN 2000 AND 2100)
);
--> statement-breakpoint
CREATE TABLE "account" (
	"id" uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid() NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" uuid NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid() NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" uuid NOT NULL,
	"impersonated_by" text,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"role" text,
	"banned" boolean DEFAULT false,
	"ban_reason" text,
	"ban_expires" timestamp,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid() NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_student_id_students_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_section_id_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."sections"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_grade_grades_code_fk" FOREIGN KEY ("grade") REFERENCES "public"."grades"("code") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "modules" ADD CONSTRAINT "modules_placement_test_id_placement_tests_id_fk" FOREIGN KEY ("placement_test_id") REFERENCES "public"."placement_tests"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "modules" ADD CONSTRAINT "modules_min_class_level_id_class_levels_id_fk" FOREIGN KEY ("min_class_level_id") REFERENCES "public"."class_levels"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_modules" ADD CONSTRAINT "planned_modules_student_id_students_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_modules" ADD CONSTRAINT "planned_modules_module_id_modules_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."modules"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_modules" ADD CONSTRAINT "planned_modules_term_id_terms_id_fk" FOREIGN KEY ("term_id") REFERENCES "public"."terms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prerequisites" ADD CONSTRAINT "prerequisites_module_id_modules_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."modules"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prerequisites" ADD CONSTRAINT "prerequisites_prerequisite_module_id_modules_id_fk" FOREIGN KEY ("prerequisite_module_id") REFERENCES "public"."modules"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prerequisites" ADD CONSTRAINT "prerequisites_min_grade_grades_code_fk" FOREIGN KEY ("min_grade") REFERENCES "public"."grades"("code") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prior_credits" ADD CONSTRAINT "prior_credits_student_id_students_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prior_credits" ADD CONSTRAINT "prior_credits_module_id_modules_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."modules"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prior_credits" ADD CONSTRAINT "prior_credits_grade_grades_code_fk" FOREIGN KEY ("grade") REFERENCES "public"."grades"("code") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programme_modules" ADD CONSTRAINT "programme_modules_module_id_modules_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."modules"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programme_modules" ADD CONSTRAINT "programme_modules_requirement_fk" FOREIGN KEY ("programme_id","category_id") REFERENCES "public"."programme_requirements"("programme_id","category_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programme_requirements" ADD CONSTRAINT "programme_requirements_programme_id_programmes_id_fk" FOREIGN KEY ("programme_id") REFERENCES "public"."programmes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programme_requirements" ADD CONSTRAINT "programme_requirements_category_id_requirement_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."requirement_categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "section_meetings" ADD CONSTRAINT "section_meetings_section_id_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."sections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sections" ADD CONSTRAINT "sections_module_id_modules_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."modules"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sections" ADD CONSTRAINT "sections_term_id_terms_id_fk" FOREIGN KEY ("term_id") REFERENCES "public"."terms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_placements" ADD CONSTRAINT "student_placements_student_id_students_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_placements" ADD CONSTRAINT "student_placements_placement_test_id_placement_tests_id_fk" FOREIGN KEY ("placement_test_id") REFERENCES "public"."placement_tests"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "students" ADD CONSTRAINT "students_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "students" ADD CONSTRAINT "students_programme_id_programmes_id_fk" FOREIGN KEY ("programme_id") REFERENCES "public"."programmes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "enrollments_section_idx" ON "enrollments" USING btree ("section_id");--> statement-breakpoint
CREATE INDEX "planned_modules_term_idx" ON "planned_modules" USING btree ("term_id");--> statement-breakpoint
CREATE INDEX "prerequisites_prerequisite_idx" ON "prerequisites" USING btree ("prerequisite_module_id");--> statement-breakpoint
CREATE INDEX "prior_credits_module_idx" ON "prior_credits" USING btree ("module_id");--> statement-breakpoint
CREATE INDEX "programme_modules_module_idx" ON "programme_modules" USING btree ("module_id");--> statement-breakpoint
CREATE INDEX "sections_term_idx" ON "sections" USING btree ("term_id");--> statement-breakpoint
CREATE INDEX "students_programme_idx" ON "students" USING btree ("programme_id");--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");