import type { ModuleState, StudentModule } from "@/lib/types";

// Geometry for the prerequisite map (map.html): four year columns of
// 190×52 pills, 120px apart vertically.

export const PILL_W = 190;
export const PILL_H = 52;
const COL_X = [20, 280, 540, 790];
const TOP = 84;
const ROW = 120;

export type Placed = StudentModule & { x: number; y: number };

export function placeModules(modules: StudentModule[]) {
  const rows = new Map<number, number>();
  const placed: Placed[] = modules.map((m) => {
    const row = rows.get(m.year) ?? 0;
    rows.set(m.year, row + 1);
    return { ...m, x: COL_X[m.year - 1], y: TOP + row * ROW };
  });
  const maxRows = Math.max(...rows.values());
  return { placed, width: 1000, height: TOP + (maxRows - 1) * ROW + PILL_H + 34, columns: COL_X };
}

/** Edge from prerequisite `a` into module `b`. */
export function edgePath(a: Placed, b: Placed) {
  const ay = a.y + PILL_H / 2;
  const by = b.y + PILL_H / 2;
  if (a.x === b.x) {
    const cx = a.x + PILL_W / 2;
    if (b.y - a.y === ROW) return `M${cx} ${a.y + PILL_H} V${b.y}`;
    // Same column, not adjacent: loop round the right-hand side.
    const rx = a.x + PILL_W;
    return `M${rx} ${ay} C${rx + 40} ${ay}, ${rx + 40} ${by}, ${rx} ${by}`;
  }
  const x1 = a.x + PILL_W;
  const x2 = b.x;
  return `M${x1} ${ay} C${x1 + 40} ${ay}, ${x2 - 40} ${by}, ${x2} ${by}`;
}

export const STATE_LABEL: Record<ModuleState, string> = {
  completed: "Completed",
  enrolled: "In progress",
  ready: "Ready to take",
  locked: "Locked",
};
