import { Card } from "@/components/app/ui";
import { Skeleton } from "@/components/ui/skeleton";

// Mirrors report-loading.html.
const BARS: [number, number][] = [
  [65.7, 64], [149.1, 64], [232.6, 144], [316, 64], [399.4, 64], [482.9, 94], [566.3, 144],
];

export function ReportSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your credit report" className="grid grid-cols-12 gap-5 narrow:grid-cols-1 narrow:gap-4">
      <Card as="div" className="col-span-5 flex flex-col gap-5 p-7 narrow:col-span-1 narrow:p-5">
        <Skeleton className="h-3.5 w-[170px]" />
        <span className="flex items-center gap-8 narrow:flex-col narrow:items-start">
          <span className="sweep block size-[220px] shrink-0 rounded-full border-[18px] border-skeleton" />
          <span className="flex flex-col gap-5">
            <Skeleton className="h-[34px] w-[100px]" />
            <Skeleton className="h-[34px] w-[100px]" />
            <Skeleton className="h-[34px] w-[100px]" />
          </span>
        </span>
        <span className="flex flex-col gap-2.5">
          <Skeleton className="h-3 w-[90%]" />
          <Skeleton className="h-3 w-[40%]" />
        </span>
      </Card>
      <Card as="div" className="col-span-7 flex flex-col gap-[26px] p-7 narrow:col-span-1 narrow:p-5">
        <Skeleton className="h-3.5 w-[130px]" />
        {[200, 120, 160, 90].map((w) => (
          <span key={w} className="flex flex-col gap-2.5">
            <Skeleton className="h-3.5" style={{ width: w }} />
            <Skeleton shape="pill" className="h-2 w-full" />
          </span>
        ))}
      </Card>
      <Card as="div" className="col-span-7 flex flex-col gap-[18px] p-7 narrow:col-span-1 narrow:p-5">
        <span className="flex justify-between">
          <Skeleton className="h-3.5 w-[160px]" />
          <Skeleton className="h-3 w-[150px]" />
        </span>
        <div className="sweep">
          <svg viewBox="0 0 640 270" width="100%" aria-hidden="true" className="block">
            {[214, 149.3, 84.7, 20].map((y) => (
              <line key={y} x1="44" x2="628" y1={y} y2={y} stroke="#EEF0F2" />
            ))}
            {BARS.map(([x, y]) => (
              <g key={x}>
                <rect x={x} y={y} width="40" height={214 - y} rx="6" fill="#E9EBEE" />
                <rect x={x - 4} y="228" width="48" height="10" rx="5" fill="#E9EBEE" />
              </g>
            ))}
          </svg>
        </div>
      </Card>
      <Card as="div" className="col-span-5 flex flex-col gap-1.5 p-7 narrow:col-span-1 narrow:p-5">
        <span className="flex justify-between pb-3.5">
          <Skeleton className="h-3.5 w-[150px]" />
          <Skeleton className="h-3.5 w-[140px]" />
        </span>
        {[190, 170, 150, 100].map((w, i) => (
          <span key={w} className={`flex items-center justify-between border-t border-hairline ${i === 3 ? "pt-4" : "py-4"}`}>
            <span className="flex flex-col gap-2">
              <Skeleton className="h-3 w-[70px]" />
              <Skeleton className="h-3" style={{ width: w }} />
            </span>
            <Skeleton shape="pill" className="h-[26px] w-[60px]" />
          </span>
        ))}
      </Card>
    </div>
  );
}
