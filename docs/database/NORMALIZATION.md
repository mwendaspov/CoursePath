# How the CoursePath database is normalised (up to 3NF)

## The short version

> **Every fact is saved once, in the one table where it belongs.**

If a fact is saved in two places, one copy can be changed and the other forgotten. After that, the database contradicts itself. Normalisation is the set of steps that stops this from happening.

There are three steps, called normal forms:

| Step | In plain words |
| --- | --- |
| **1NF** | One value per box. |
| **2NF** | Each fact belongs to the *whole* key, not part of it. |
| **3NF** | Each fact belongs to the key *directly*, not through another column. |

An easy way to remember it: **"the key, the whole key, and nothing but the key."**

---

## Two words you need first

**Key:** the column (or columns) that tells one row apart from all the others.

- In `modules`, the key is the module code. There is only one SWE 3030.
- In `prior_credits`, the key is the **pair** (student, module). One student has one result per module.

**Depends on:** if knowing A tells you B, then B depends on A.

- Knowing the code SWE 3030 tells you its title, so **title depends on code**.

The three rules below only use these two ideas.

---

## 1NF: one value per box

**The rule:** every box in the table holds just one value. No lists, no "Course 1, Course 2, Course 3" columns, and every table has a key.

**Why it matters:** you can't search inside a list properly, and the database can't check what's in it.

### What it would look like if we broke it

A sections table that puts all the class times in one box:

| section | meetings |
| --- | --- |
| SWE 3020 A | Mon & Wed 10:00–11:30 |

Try asking "which classes are on Monday?" and you have to read the text and guess.

### What CoursePath does instead

`section_meetings` gives each class its own row:

| section | weekday | starts | ends |
| --- | --- | --- | --- |
| SWE 3020 A | Monday | 10:00 | 11:30 |
| SWE 3020 A | Wednesday | 10:00 | 11:30 |

Prerequisites follow the same rule. ENG 2206 needs two modules, but we never write "GRM 2000, ENG 1106" in one box. `prerequisites` has one row for each pair:

| module | needs | minimum grade |
| --- | --- | --- |
| ENG 2206 | GRM 2000 | |
| ENG 2206 | ENG 1106 | C |

Each row also has room for its own minimum grade. Questions like "what does ENG 1106 unlock?" are now a simple search.

---

## 2NF: each fact belongs to the whole key

**The rule:** first follow 1NF. Then, if the key is made of **two or more columns**, every other column must need **all** of them, not just one.

(If a table's key is a single column, it is already in 2NF.)

### What it would look like if we broke it

`programme_modules` says which modules are in which programme. Its key is the pair (programme, module). Suppose we also saved the module's title there. Today only Software Engineering is in the database, so the second programme below is made up to show the problem:

| programme | module | title | year |
| --- | --- | --- | --- |
| Software Engineering | APT 3010 | Introduction to Artificial Intelligence | 2 |
| *(another programme)* | APT 3010 | Introduction to Artificial Intelligence | 3 |

The title only needs the **module** half of the key. It has nothing to do with the programme. So the same title is copied once for every programme. If someone fixes a typo in one row, the other row is still wrong.

### What CoursePath does instead

- The title and credits are saved once, in `modules`.
- `programme_modules` keeps only the facts that need **both** the programme and the module: its category, whether it's required, and the recommended year and semester.

The year *does* belong here, because APT 3010 might be Year 2 in one programme and Year 3 in another. It needs both halves of the key.

**Another example:** in `prior_credits` (student, module, grade), the grade needs both columns. You can't know a grade from the student alone or from the module alone. So the table follows 2NF.

---

## 3NF: each fact belongs to the key directly

**The rule:** first follow 2NF. Then no column should get its value **through another column** that isn't the key. That kind of chain (A tells you B, and B tells you C) is called a **transitive dependency**.

### What it would look like if we broke it

This is the clearest example in the project. Picture `enrollments` saving the module and the term as well as the section:

| enrolment | student | section | module | term |
| --- | --- | --- | --- | --- |
| 1 | Wanjiru | SWE 3020 A | SWE 3020 | Spring 2027 |

But the **section** already tells you the module and the term. The chain is:

```
enrolment → section → module and term
```

Suppose an admin moves section A to Summer 2027. The `sections` table now says Summer, while this row still says Spring. The database disagrees with itself.

### What CoursePath does instead

`enrollments` saves only the section. To get the module and term, the database follows the section to them, so there is only ever one answer.

| enrolment | student | section |
| --- | --- | --- |
| 1 | Wanjiru | SWE 3020 A |

**Two more examples:**

- `students` saves the programme's **id**, not its name. The name depends on the programme, not on the student, so it is stored once in `programmes`.
- Grade points (A = 4.0, B = 3.0 …) are saved once, in `grades`. They aren't copied into every enrolment, because the points come from the letter grade, not from the enrolment.

---

## Related idea: we don't store things we can work out

CoursePath never saves:

- a student's class level (Freshman to Senior)
- their total credits
- whether a module is done, ready or locked
- their expected graduation term

These are worked out from the student's results every time they're needed, so they can never be out of date.

Strictly speaking, this is about **derived data** rather than one of the three normal forms. It does follow the same idea, though: save each fact once.

---

## The database checks the rules itself

The rules aren't left for the app to follow. Postgres enforces them:

- **Foreign keys:** an enrolment can't point to a section that doesn't exist.
- **Unique keys:** you can't add Spring 2027 twice, or two "section A" groups of the same module in one term.
- **Check rules:** for example, a term must end after it starts, a class must end after it begins, and a student ID has 6 digits.
- **A combined foreign key on `programme_modules`:** a module can only be placed in a category the programme actually uses.
- **A trigger:** stops a prerequisite loop, where A needs B and B needs A.

---

## How to present it (about 3 minutes)

1. **Start with the paper advising form.** Show it as one big table where everything is in one row: student details, then module, grade, module, grade, and so on, with the prerequisites written as lists.
2. **1NF:** "Lists in one box are hard to search, so each class time and each prerequisite gets its own row."
3. **2NF:** "The module's title belongs to the module, not to the programme, so it moves to `modules`."
4. **3NF:** "The section already tells us the module and term, so `enrollments` keeps only the section."
5. **Show the ERD**, and end with: *"Every fact is saved once, in the table whose key it describes."*

---

## Questions you might be asked

**"Why does `modules` have both an `id` and a `code`?"**
The `id` is a plain number the database uses to link tables. The `code` (SWE 3030) is what people read, and it is also unique. If a code ever changes, nothing linked to it breaks.

**"Shouldn't the instructor have their own table?"**
Right now we only save the instructor's name, and it belongs to the section, so 3NF holds. If we later saved their email or office, those would belong to the instructor rather than the section. Then we would add an `instructors` table.

**"Why are season and status fixed lists, while grades get a whole table?"**
Season (fall, spring, summer) and status (registered, withdrawn) are just names. Grades carry extra facts (points, ranking, pass or fail), so they need their own table.

**"Did you go beyond 3NF, to BCNF?"**
We aimed for 3NF. In our tables, the only columns that decide other columns are the keys, so they appear to meet BCNF too. Only bring this up if you're asked.
