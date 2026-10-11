import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatCode } from "@/lib/utils";
import type { ReportData } from "./Report";

// The exported credit report: same figures as the page, laid out for A4.

const INK = "#15171C";
const INK2 = "#4A4F59";
const HINT = "#5B606A";
const ACCENT = "#2440D6";
const TRACK = "#E6E8EB";
const LINE = "#EEF0F2";

const s = StyleSheet.create({
  page: { padding: 44, fontFamily: "Helvetica", fontSize: 10.5, color: INK },
  brand: { fontFamily: "Helvetica-Bold", fontSize: 12, marginBottom: 22 },
  h1: { fontFamily: "Helvetica-Bold", fontSize: 22, marginBottom: 4 },
  sub: { color: INK2, marginBottom: 2 },
  hint: { color: HINT, fontSize: 9 },
  section: { marginTop: 22 },
  h2: { fontFamily: "Helvetica-Bold", fontSize: 12, marginBottom: 10 },
  figures: { flexDirection: "row", gap: 28, marginBottom: 10 },
  figure: { flexDirection: "column" },
  big: { fontFamily: "Helvetica-Bold", fontSize: 18 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, borderTopWidth: 1, borderTopColor: LINE },
  mono: { fontFamily: "Courier-Bold" },
  bar: { flexDirection: "row", height: 6, backgroundColor: TRACK, borderRadius: 3, marginTop: 4, marginBottom: 10 },
});

export function CreditReportPdf({ report, student }: { report: ReportData; student: { name: string; studentId: string; programme: string } }) {
  const { credits, route } = report;
  const remaining = credits.required - credits.completed - credits.inProgress;
  return (
    <Document title={`Credit report, ${student.name}`} author="CoursePath">
      <Page size="A4" style={s.page}>
        <Text style={s.brand}>CoursePath</Text>
        <Text style={s.h1}>Credit report</Text>
        <Text style={s.sub}>
          {student.name}, student ID {student.studentId}, {student.programme}
        </Text>
        <Text style={s.hint}>Updated {credits.updated}</Text>

        <View style={s.section}>
          <Text style={s.h2}>Progress to graduation</Text>
          <View style={s.figures}>
            {[
              ["Completed", credits.completed],
              ["In progress", credits.inProgress],
              ["Remaining", remaining],
              ["Required", credits.required],
            ].map(([label, value]) => (
              <View key={label} style={s.figure}>
                <Text style={s.hint}>{label}</Text>
                <Text style={s.big}>{value}</Text>
              </View>
            ))}
          </View>
          <Text style={{ color: INK2 }}>
            Expected graduation: {credits.graduationTerm}, at about {credits.creditsPerSemester} credits a semester.
          </Text>
        </View>

        <View style={s.section}>
          <Text style={s.h2}>By requirement</Text>
          {credits.byRequirement.map((r) => (
            <View key={r.label}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text>{r.label}</Text>
                <Text style={s.mono}>
                  {r.completed} / {r.required}
                </Text>
              </View>
              <View style={s.bar}>
                <View style={{ width: `${(r.completed / r.required) * 100}%`, backgroundColor: INK, borderRadius: 3 }} />
                <View style={{ width: `${(r.inProgress / r.required) * 100}%`, backgroundColor: ACCENT }} />
              </View>
            </View>
          ))}
        </View>

        <View style={s.section}>
          <Text style={s.h2}>Credits by semester</Text>
          {credits.bySemester.map((t) => (
            <View key={t.term} style={s.row}>
              <Text>{t.term}</Text>
              <Text style={s.mono}>
                {t.credits}
                {t.inProgress ? " (in progress)" : ""}
              </Text>
            </View>
          ))}
        </View>

        <View style={s.section}>
          <Text style={s.h2}>Next on your route</Text>
          {route.map((m) => (
            <View key={m.code} style={s.row}>
              <Text>
                <Text style={s.mono}>{formatCode(m.code)}</Text> {m.title}
              </Text>
              <Text style={{ color: m.state === "ready" ? ACCENT : INK2 }}>
                {m.state === "ready" ? "Ready" : "Locked"}
                {m.term ? `, ${m.term}` : ""}
              </Text>
            </View>
          ))}
        </View>
      </Page>
    </Document>
  );
}
