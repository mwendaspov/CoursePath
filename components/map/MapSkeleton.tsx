import { Card } from "@/components/app/ui";
import { Skeleton } from "@/components/ui/skeleton";

// Mirrors the chain map: chain chips, a heading, one chain as a tree, then the side panel.
const CHIPS = [132, 168, 140, 186, 158, 176, 150, 128];
const PILLS: [number, number][] = [
  [18, 18], [248, 18], [478, 18],
  [478, 92],
  [248, 166], [478, 166],
  [248, 240],
];
const LINES = ["M208 44 H248", "M438 44 H478", "M438 44 H458 V118 H478", "M208 44 H228 V192 H248", "M438 192 H478", "M208 44 H228 V266 H248"];

export function MapSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your prerequisite map" className="grid grid-cols-12 items-start gap-5 narrow:grid-cols-1 narrow:gap-4">
      <Card as="div" className="col-span-9 flex flex-col gap-5 p-5 narrow:col-span-1 narrow:p-4">
        <span className="flex flex-wrap gap-2 narrow:flex-nowrap narrow:overflow-hidden">
          {CHIPS.map((w, i) => (
            <Skeleton key={i} shape="pill" className="h-10 shrink-0" style={{ width: w }} />
          ))}
        </span>
        <span className="flex items-center justify-between gap-4 px-1">
          <Skeleton className="h-4 w-[220px]" />
          <Skeleton className="h-3 w-[260px] narrow:hidden" />
        </span>
        <div className="sweep overflow-hidden rounded-[14px] bg-card-2">
          <svg viewBox="0 0 690 310" width="100%" aria-hidden="true" className="block max-w-[690px]">
            <g fill="none" stroke="#E9EBEE" strokeWidth="2.5" strokeLinecap="round">
              {LINES.map((d) => (
                <path key={d} d={d} />
              ))}
            </g>
            {PILLS.map(([x, y]) => (
              <rect key={`${x}-${y}`} x={x} y={y} width="190" height="52" rx="26" fill="#E9EBEE" />
            ))}
          </svg>
        </div>
        <span className="flex flex-wrap gap-[22px] px-1.5 py-1">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-[110px]" />
          <Skeleton className="h-3 w-20" />
        </span>
      </Card>
      <Card as="div" className="col-span-3 flex flex-col gap-[22px] p-6 narrow:col-span-1 narrow:p-5">
        <Skeleton className="h-3 w-[120px]" />
        <span className="flex flex-col gap-2.5">
          <Skeleton shape="pill" className="h-[26px] w-[76px]" />
          <Skeleton className="h-6 w-[130px]" />
          <Skeleton className="h-4 w-[80%]" />
        </span>
        <span className="flex flex-col gap-2.5">
          <Skeleton className="h-3 w-[60%]" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-3 w-[70%]" />
        </span>
        {[0, 1].map((i) => (
          <span key={i} className="flex flex-col gap-2.5">
            <Skeleton className="h-3 w-[60px]" />
            <Skeleton className="h-10 w-full" />
          </span>
        ))}
        <Skeleton shape="pill" className="h-11 w-full" />
      </Card>
    </div>
  );
}
