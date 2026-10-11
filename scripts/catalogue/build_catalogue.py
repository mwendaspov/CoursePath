"""
Builds lib/db/seed/catalogue.ts from the USIU-A advising workbook (sheet "SWE UG23").

  pip install xlrd
  python3 scripts/catalogue/build_catalogue.py "path/to/Course_Advising_Forms_2022-2024.xls" lib/db/seed/catalogue.ts

Then run `npm run db:seed`. Pool lists (languages, electives) and the known issues are kept in this file.
"""
import sys, re, json, xlrd
b = xlrd.open_workbook(sys.argv[1]); s = b.sheet_by_name('SWE UG23')
code_re = re.compile(r'^([A-Z]{3})\s*(\d{4})\s*:?\s*(.+)$')
year, block, rows = 0, 0, []
for r in range(s.nrows):
    cells = [str(s.cell_value(r,c)).strip() for c in range(s.ncols)]
    line = ' '.join(cells)
    m = re.search(r'(FIRST|SECOND|THIRD|FOURTH) YEAR', line)
    if m: year = ['FIRST','SECOND','THIRD','FOURTH'].index(m.group(1))+1; block = 0; continue
    if cells[1] == 'COURSE': block += 1; continue
    if year and re.fullmatch(r'\d+\.0', cells[0] or ''):
        slot = int(float(cells[0])); course = re.sub(r'\s+',' ',cells[1]); prereq = cells[2]; units = cells[4]
        cm = code_re.match(course)
        rows.append(dict(slot=slot, year=year, block=block, code=(cm.group(1)+cm.group(2)) if cm else None,
                         title=cm.group(3).strip() if cm else course, prereq=prereq, units=units))
    if r > 84: # elective lists
        cm = code_re.match(re.sub(r'\s+',' ',cells[0])) if cells[0] else None
        if cm: rows.append(dict(pool=True, code=cm.group(1)+cm.group(2), title=re.sub(r'\s*\(Mandatory\)','',cm.group(3)).strip(), row=r))

slots = [r for r in rows if 'slot' in r]
assert len(slots) == 50

UNI_CORE = {'SUS1010','ENG1106','FIL1010','GRM2000','ENG2206','CMS3700','SEN4800'}
def category(code):
    if code.startswith('MTH'): return 'maths'
    if code in UNI_CORE: return 'university_core'
    if code == 'NSC2215': return 'gen_ed_electives'
    return 'major'

modules, pm, prereqs = [], [], []
def add(code, title, cat, req, year, sem, placement=None, level=None):
    modules.append(dict(code=code, title=title, placement=placement, level=level))
    pm.append(dict(code=code, category=cat, required=req, year=year, semester=sem))

for r in slots:
    code, p = r['code'], r['prereq']
    if not code: continue
    title = 'Introduction to Physical Mechanics' if code == 'NSC2215' else r['title']
    placement = level = None
    m = re.match(r'Pass (IST|ENG|MTH) Placement Exam', p)
    if m: placement = m.group(1); p = ''
    lm = re.search(r'(Sophomore|Junior|Senior) Standing', p)
    if lm: level = lm.group(1).lower()
    p = p.replace('(Grade C & above)', '(GRADE_C)')
    for part in re.split(r',|&', p):
        part = part.strip()
        cm = re.match(r'([A-Z]{3})\s*(\d{4})(\s*\(GRADE_C\))?', part)
        if cm: prereqs.append(dict(module=code, prereq=cm.group(1)+cm.group(2), minGrade='C' if cm.group(3) else None))
    add(code, title, category(code), True, r['year'], r['block'], placement, level)

langs = [('FRN','French'),('SPN','Spanish'),('JPN','Japanese'),('CHI','Chinese'),('SWA','Kiswahili'),('ARB','Arabic')]
for pre, name in langs:
    add(f'{pre}1000', f'{name} I', 'foreign_language', False, 2, 1)
    add(f'{pre}1001', f'{name} II', 'foreign_language', False, 2, 2)
    prereqs.append(dict(module=f'{pre}1001', prereq=f'{pre}1000', minGrade=None))
for code, title in [('PHL3310','Ethics and Value Theory'),('SOC2201','Introduction to Sociology'),
                    ('MGT3010','Overview of Management Practice'),('MKT3010','Principles of Marketing'),
                    ('JRN3015','Media Management')]:
    add(code, title, 'gen_ed_electives', False, 2, 3)
for code, title in [('APT3095','Cloud Computing and Virtualization'),('SWE4070','Advanced Web-Based Systems Development'),
                    ('SWE4080','Computer and Network Security'),('DST4010','Distributed Systems'),
                    ('SWE4090','Enterprise Resource Planning Systems')]:
    add(code, title, 'swe_electives', False, 3, 3)

# The advising form has SWE3020 needing SWE3050 AND SWE3050 needing SWE3020 (in UG20 and UG23).
# The form schedules SWE3020 first (Y3 S2) and SWE3050 later (Y3 S3), so the SWE3020 → SWE3050 edge is the typo.
LOOP = dict(module='SWE3020', prereq='SWE3050', minGrade=None)
assert LOOP in prereqs
prereqs.remove(LOOP)

codes = {m['code'] for m in modules}
for p in prereqs: assert p['module'] in codes and p['prereq'] in codes, p

def ts(v): return json.dumps(v, ensure_ascii=False)
out = []
out.append('''/**
 * USIU-A BSc Software Engineering — 2023–2024 catalog (advising form sheet "SWE UG23").
 * Generated from the advising workbook; edit the workbook parser, not this file, if the catalogue changes.
 *
 * Language course titles (French I, French II, …) are inferred from their codes: the form lists only the codes.
 */
export const programme = {
  code: "SWE-UG23",
  name: "Bachelor of Science in Software Engineering",
  catalogLabel: "2023–2024 catalog",
} as const;

/** CoursePath's grouping of the 50 required courses (the form doesn't name categories). 150 units in total. */
export const categories = [
  { code: "major", name: "Software engineering major", credits: 96 },
  { code: "maths", name: "Mathematics", credits: 15 },
  { code: "university_core", name: "University core", credits: 21 },
  { code: "gen_ed_electives", name: "General education electives", credits: 6 },
  { code: "foreign_language", name: "Foreign language", credits: 6 },
  { code: "swe_electives", name: "Software engineering electives", credits: 6 },
] as const;

export type CategoryCode = (typeof categories)[number]["code"];

/** Grade scale. Check points and the pass mark against the current USIU-A catalogue. */
export const grades = [
  { code: "A", rank: 11, points: "4.00", isPass: true },
  { code: "A-", rank: 10, points: "3.70", isPass: true },
  { code: "B+", rank: 9, points: "3.30", isPass: true },
  { code: "B", rank: 8, points: "3.00", isPass: true },
  { code: "B-", rank: 7, points: "2.70", isPass: true },
  { code: "C+", rank: 6, points: "2.30", isPass: true },
  { code: "C", rank: 5, points: "2.00", isPass: true },
  { code: "C-", rank: 4, points: "1.70", isPass: true },
  { code: "D+", rank: 3, points: "1.30", isPass: true },
  { code: "D", rank: 2, points: "1.00", isPass: true },
  { code: "F", rank: 1, points: "0.00", isPass: false },
] as const;

/** From the form: Freshmen 0–29, Sophomores 30–59, Juniors 60–89, Seniors 90+ units. */
export const classLevels = [
  { code: "freshman", name: "Freshman", minUnits: 0 },
  { code: "sophomore", name: "Sophomore", minUnits: 30 },
  { code: "junior", name: "Junior", minUnits: 60 },
  { code: "senior", name: "Senior", minUnits: 90 },
] as const;

export const placementTests = [
  { subject: "IST", name: "IST placement exam", remedialCourseCode: "IST0999" },
  { subject: "ENG", name: "English placement exam", remedialCourseCode: "ENG0999" },
  { subject: "MTH", name: "Mathematics placement exam", remedialCourseCode: "MTH1105" },
] as const;
''')
out.append('export const modules: { code: string; title: string; credits: number; placement?: "IST" | "ENG" | "MTH"; minLevel?: "sophomore" | "junior" | "senior" }[] = [')
for m in modules:
    title = m['title'] + (' (inferred)' if False else '')
    extra = ''
    if m['placement']: extra += f', placement: "{m["placement"]}"'
    if m['level']: extra += f', minLevel: "{m["level"]}"'
    out.append(f'  {{ code: "{m["code"]}", title: {ts(m["title"])}, credits: 3{extra} }},')
out.append('];\n')
out.append('/** Where each module sits in the programme. Pool modules (languages, electives) have isRequired: false. */')
out.append('export const programmeModules: { code: string; category: CategoryCode; isRequired: boolean; year: number; semester: number }[] = [')
for p in pm:
    out.append(f'  {{ code: "{p["code"]}", category: "{p["category"]}", isRequired: {str(p["required"]).lower()}, year: {p["year"]}, semester: {p["semester"]} }},')
out.append('];\n')
out.append('/** module needs prereq (with an optional minimum grade). Every row must hold. */')
out.append('export const prerequisites: { module: string; prereq: string; minGrade?: "C" }[] = [')
for p in prereqs:
    g = ', minGrade: "C"' if p['minGrade'] else ''
    out.append(f'  {{ module: "{p["module"]}", prereq: "{p["prereq"]}"{g} }},')
out.append('];\n')
out.append('''/**
 * Problems found in the advising form. The seed skips these edges; raise them with the department.
 * CoursePath's own loop check is what caught the first one.
 */
export const catalogueIssues = [
  {
    kind: "loop",
    edge: { module: "SWE3020", prereq: "SWE3050" },
    note: "SWE 3020 lists SWE 3050 as its prerequisite, and SWE 3050 lists SWE 3020, so neither could ever be taken. The form schedules SWE 3020 first (Year 3, semester 2), so this edge is left out. That leaves SWE 3020 with no prerequisite at all, so confirm its real one with the department.",
  },
  {
    kind: "order",
    note: "SWE 3030 and SWE 3040 (Year 3, semester 2) need SWE 3050, which the form schedules a semester later (Year 3, semester 3). Kept as written.",
  },
  {
    kind: "order",
    note: "SWE 2040 (Year 2, semester 3) needs APT 3040, which the form schedules in Year 3, semester 1. Kept as written.",
  },
  {
    kind: "title",
    note: "SWE 2040 is \\"Programming with Networks\\" in UG23 but \\"Programming with Frameworks\\" in UG20. UG23 wording kept.",
  },
] as const;
''')
open(sys.argv[2],'w').write('\n'.join(out))
print(len(modules), 'modules', len(pm), 'programme rows', len(prereqs), 'prereqs')
from collections import Counter
req = Counter(p['category'] for p in pm if p['required'])
print(req, sum(req.values())*3)
