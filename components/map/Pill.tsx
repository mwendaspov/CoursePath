"use client";

import type { KeyboardEvent } from "react";
import { cn, formatCode } from "@/lib/utils";
import { PILL_H, PILL_W, STATE_LABEL, type Placed } from "./layout";

export const INK = "#15171C";
export const ACCENT = "#2440D6";
export const GREY = "#C2C7CE";

export type MapEdge = { key: string; from: string; to: string; d: string; into: Placed["state"]; touchesSelected: boolean; on: boolean };

export function Edges({ edges, opacity }: { edges: MapEdge[]; opacity: (e: MapEdge) => number }) {
  return (
    <g fill="none" strokeLinecap="round" aria-hidden="true">
      {edges.map((e) => (
        <path
          key={e.key}
          d={e.d}
          className="crit-fade"
          style={{ opacity: opacity(e) }}
          stroke={e.touchesSelected || e.into === "ready" ? ACCENT : e.into === "locked" ? GREY : INK}
          strokeWidth={e.touchesSelected ? 4 : 2.5}
          strokeDasharray={!e.touchesSelected && e.into === "locked" ? "2 7" : undefined}
        />
      ))}
    </g>
  );
}

export function Pill({
  m,
  selected,
  opacity,
  onSelect,
}: {
  m: Placed;
  selected: boolean;
  opacity: number;
  onSelect: () => void;
}) {
  const cx = m.x + PILL_W / 2;
  const shifted = m.state === "enrolled" || m.state === "locked";
  const tx = shifted ? cx + 8 : cx;
  const code = { completed: "#FFFFFF", enrolled: INK, ready: "#1A30A8", locked: "#4A4F59" }[m.state];
  const title = { completed: "#C9CDD3", enrolled: "#4A4F59", ready: "#4A4F59", locked: "#5B606A" }[m.state];
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect();
    }
  };
  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${m.pool ? "Choose one:" : formatCode(m.code)} ${m.title}, ${STATE_LABEL[m.state].toLowerCase()}`}
      onClick={onSelect}
      onKeyDown={onKey}
      className="crit-fade group/pill cursor-pointer outline-none"
      style={{ opacity }}
    >
      {/* Keyboard focus ring (SVG groups can't take a CSS outline). */}
      <rect
        x={m.x - 9}
        y={m.y - 9}
        width={PILL_W + 18}
        height={PILL_H + 18}
        rx={35}
        fill="none"
        stroke={ACCENT}
        strokeWidth="3"
        className="opacity-0 group-focus-visible/pill:opacity-100"
      />
      {selected && <rect x={m.x - 6} y={m.y - 6} width={PILL_W + 12} height={PILL_H + 12} rx={32} fill="none" stroke={ACCENT} strokeWidth="2.5" />}
      {m.state === "ready" && <rect x={m.x - 5} y={m.y - 5} width={PILL_W + 10} height={PILL_H + 10} rx={31} fill={ACCENT} fillOpacity="0.12" />}
      <rect
        x={m.x}
        y={m.y}
        width={PILL_W}
        height={PILL_H}
        rx={PILL_H / 2}
        fill={m.state === "completed" ? INK : m.state === "locked" ? "#EEF0F2" : "#FFFFFF"}
        stroke={m.state === "ready" ? ACCENT : m.state === "enrolled" ? INK : m.state === "locked" ? GREY : undefined}
        strokeWidth={m.state === "ready" ? 2.5 : m.state === "enrolled" ? 2 : 1.5}
        className={cn(m.state !== "completed" && "[transition:fill_160ms_ease] group-hover/pill:fill-[#F6F7F5]")}
      />
      {m.state === "enrolled" && <circle cx={m.x + 20} cy={m.y + PILL_H / 2} r="5" fill={INK} />}
      {m.state === "locked" && (
        <g transform={`translate(${m.x + 13} ${m.y + 18})`} fill="none" stroke="#6B707A" strokeWidth="1.8" strokeLinecap="round">
          <rect x="1" y="7" width="12" height="9" rx="2" />
          <path d="M3.5 7V5a3.5 3.5 0 0 1 7 0v2" />
        </g>
      )}
      <text x={tx} y={m.y + 23} textAnchor="middle" fontFamily="var(--font-mono), monospace" fontSize="13" fontWeight="600" fill={code}>
        {m.pool ? "Choose one" : formatCode(m.code)}
      </text>
      <text x={tx} y={m.y + 40} textAnchor="middle" fontFamily="var(--font-body), sans-serif" fontSize="11.5" fill={title}>
        {m.shortTitle ?? m.title}
      </text>
    </g>
  );
}
