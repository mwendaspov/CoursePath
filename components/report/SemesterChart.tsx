"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, XAxis, YAxis } from "recharts";
import type { SemesterCredits } from "@/lib/types";

// Recharts bar chart styled as report.html: ink bars with a 6px top radius,
// value labels above, a hatched accent bar for the term in progress, and
// gridlines at 0/6/12/18. Bars grow from the bottom with CSS (`.grow-y`),
// so Recharts' own animation is off.

type BarShapeProps = { x?: number; y?: number; width?: number; height?: number; index?: number; payload?: SemesterCredits };

function RoundedBar({ x = 0, y = 0, width = 0, height = 0, index = 0, payload }: BarShapeProps) {
  if (height <= 0) return null;
  const r = Math.min(6, height);
  const d = `M${x} ${y + height} V${y + r} Q${x} ${y} ${x + r} ${y} H${x + width - r} Q${x + width} ${y} ${x + width} ${y + r} V${y + height} Z`;
  return <path className="grow-y" style={{ ["--d" as string]: index }} d={d} fill={payload?.inProgress ? "url(#hatch)" : "#15171C"} />;
}

/** Term label; below 860px it splits onto two lines ("Summer" / "25") so seven terms fit. */
function TermTick({ x = 0, y = 0, payload }: { x?: number; y?: number; payload?: { value: string } }) {
  const label = payload?.value ?? "";
  const [season, year] = label.split(" ");
  const short = ({ Spring: "Spr", Summer: "Sum" } as Record<string, string>)[season] ?? season;
  return (
    <text x={x} y={y + 12} textAnchor="middle" fontFamily="var(--font-body), sans-serif" fontSize="12.5" fill="#4A4F59">
      <tspan className="narrow:hidden">{label}</tspan>
      <tspan className="hidden narrow:inline" x={x} fontSize="11.5">
        {short}
      </tspan>
      <tspan className="hidden narrow:inline" x={x} dy="14" fontSize="11.5">
        {year}
      </tspan>
    </text>
  );
}

export function SemesterChart({ data }: { data: SemesterCredits[] }) {
  // A term tops out near 18 credits, but the "Before CoursePath" bar can hold years of credit.
  const step = Math.max(...data.map((d) => d.credits), 0) > 24 ? 12 : 6;
  const top = Math.max(18, Math.ceil(Math.max(...data.map((d) => d.credits), 0) / step) * step);
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  const label = `Credits earned per semester: ${data
    .map((d) => `${d.term} ${d.credits}${d.inProgress ? " in progress" : ""}`)
    .join(", ")}.`;
  return (
    <div role="img" aria-label={label} className="h-[270px] w-full overflow-hidden">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 24, right: 8, bottom: 4, left: -8 }} accessibilityLayer={false}>
          <defs>
            <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="7" height="7" fill="#E8ECFD" />
              <rect width="3" height="7" fill="#2440D6" />
            </pattern>
          </defs>
          <CartesianGrid vertical={false} stroke="#EEF0F2" />
          <YAxis
            domain={[0, top]}
            ticks={ticks}
            axisLine={false}
            tickLine={false}
            width={44}
            tick={{ fontFamily: "var(--font-mono), monospace", fontSize: 12, fill: "#6B707A" }}
          />
          <XAxis
            dataKey="term"
            axisLine={{ stroke: "#C9CDD3" }}
            tickLine={false}
            interval={0}
            height={40}
            tick={<TermTick />}
          />
          <Bar dataKey="credits" maxBarSize={40} isAnimationActive={false} shape={RoundedBar}>
            <LabelList
              dataKey="credits"
              position="top"
              offset={8}
              style={{ fontFamily: "var(--font-mono), monospace", fontSize: 12, fontWeight: 600, fill: "#15171C" }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
