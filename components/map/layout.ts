import type { ModuleState, StudentModule } from "@/lib/types";

// Pill geometry shared by the chain map (chains.ts) and the pills (Pill.tsx).

export const PILL_W = 190;
export const PILL_H = 52;

export type Placed = StudentModule & { x: number; y: number };

export const STATE_LABEL: Record<ModuleState, string> = {
  completed: "Completed",
  enrolled: "In progress",
  ready: "Ready to take",
  locked: "Locked",
};
