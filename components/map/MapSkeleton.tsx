import { Card } from "@/components/app/ui";
import { Skeleton } from "@/components/ui/skeleton";

// Mirrors map-loading.html: grey pills in four columns, then the side panel.
const PILLS: [number, number][] = [
  [20, 84], [20, 204], [20, 324],
  [280, 84], [280, 204], [280, 324],
  [540, 84], [540, 204], [540, 324], [540, 444],
  [790, 84], [790, 204], [790, 324], [790, 444],
];

export function MapSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your prerequisite map" className="grid grid-cols-12 items-start gap-5 narrow:grid-cols-1 narrow:gap-4">
      <Card as="div" className="col-span-9 flex flex-col gap-4 p-5 narrow:col-span-1 narrow:p-4">
        <div className="sweep overflow-hidden rounded-[14px] bg-card-2 px-4 pt-3 pb-5">
          <svg viewBox="0 0 1000 530" width="100%" aria-hidden="true" className="block min-w-[720px]">
            {[83, 343, 603, 853].map((x) => (
              <rect key={x} x={x} y="30" width="64" height="12" rx="6" fill="#E9EBEE" />
            ))}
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
