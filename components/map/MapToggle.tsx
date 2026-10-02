"use client";

import { useSearchParams } from "next/navigation";
import { ToggleGroup } from "@/components/ui/toggle-group";

export type MapViewMode = "all" | "critical";

/** Update one query parameter in place, without a server round trip. */
export function setParam(key: string, value: string | null) {
  const params = new URLSearchParams(window.location.search);
  if (value === null) params.delete(key);
  else params.set(key, value);
  const qs = params.toString();
  window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
}

export function useMapView(): MapViewMode {
  return useSearchParams().get("view") === "critical" ? "critical" : "all";
}

/** "Whole programme" / "My critical path" segmented control in the page header. */
export function MapToggle() {
  const view = useMapView();
  return (
    <ToggleGroup
      aria-label="Map view"
      itemWidth={164}
      value={view}
      onValueChange={(v) => setParam("view", v === "critical" ? "critical" : null)}
      options={[
        { value: "all", label: "Whole programme" },
        { value: "critical", label: "My critical path" },
      ]}
    />
  );
}
