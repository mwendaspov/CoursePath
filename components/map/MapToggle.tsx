"use client";

import { useSearchParams } from "next/navigation";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { setParam } from "@/lib/url";

export type MapViewMode = "all" | "critical";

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
