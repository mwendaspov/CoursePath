import { Card } from "@/components/app/ui";
import { Skeleton } from "@/components/ui/skeleton";

// Mirrors register-loading.html.
const ROWS: [number, number, number, number][] = [
  [62, 90, 100, 90],
  [56, 90, 100, 90],
  [48, 90, 80, 70],
  [40, 200, 80, 70],
  [36, 180, 80, 70],
];

export function RegisterSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading modules" className="grid grid-cols-12 items-start gap-5 narrow:grid-cols-1 narrow:gap-4">
      <Card as="div" className="col-span-8 flex flex-col gap-2 p-6 narrow:col-span-1 narrow:p-5">
        <span className="flex flex-wrap items-end gap-3 pb-3.5">
          <span className="flex min-w-0 flex-auto flex-col gap-2.5">
            <Skeleton className="h-3 w-[110px]" />
            <Skeleton className="h-[46px] w-full" />
          </span>
          <Skeleton shape="pill" className="h-[46px] w-[372px] max-w-full" />
        </span>
        {ROWS.map(([title, meta, tag, btn], i) => (
          <span
            key={i}
            className="grid grid-cols-[minmax(0,1fr)_80px_132px_116px] items-center gap-4 border-t border-hairline px-1 py-[18px] narrow:grid-cols-[minmax(0,1fr)_auto]"
          >
            <span className="flex flex-col gap-2">
              <Skeleton className="h-3.5" style={{ width: `${title}%` }} />
              <Skeleton className="h-3 max-w-full" style={{ width: meta }} />
            </span>
            <Skeleton className="h-3 w-[60px] narrow:hidden" />
            <Skeleton shape="pill" className="h-[26px] narrow:hidden" style={{ width: tag }} />
            <Skeleton shape="pill" className="h-9 justify-self-end" style={{ width: btn }} />
          </span>
        ))}
      </Card>
      <Card as="div" className="col-span-4 flex flex-col gap-[18px] p-6 narrow:col-span-1 narrow:p-5">
        <span className="flex justify-between">
          <Skeleton className="h-3.5 w-[120px]" />
          <Skeleton className="h-3.5 w-[90px]" />
        </span>
        {[0, 1].map((i) => (
          <span key={i} className="flex flex-col gap-2.5 border-t border-hairline pt-[18px]">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-[70%]" />
            <Skeleton className="h-3 w-[60px]" />
            <Skeleton className="h-[46px] w-full" />
          </span>
        ))}
        <Skeleton shape="pill" className="h-[50px] w-full" />
      </Card>
    </div>
  );
}
