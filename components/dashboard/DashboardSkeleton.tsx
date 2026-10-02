import { Card } from "@/components/app/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Mirrors dashboard-loading.html: the same four cards, blocks in #E9EBEE.
export function DashboardSkeleton() {
  const columns = [
    [70, 50, null, 90, 70, null, 86, 60],
    [70, 50, null, 90, 70, null, 86, 60, null, "slot"],
    [60, 50, null, 90, 70, null, 86, 60, null, "slot"],
    [70, 50, null, 80, 64, null, "slot"],
  ] as const;

  return (
    <div aria-busy="true" aria-label="Loading your dashboard" className="grid grid-cols-12 gap-5 narrow:grid-cols-1 narrow:gap-4">
      <Card
        as="div"
        className="col-span-12 grid grid-cols-[minmax(0,1fr)_300px] items-center gap-10 px-8 py-7 narrow:col-span-1 narrow:grid-cols-1 narrow:p-5"
      >
        <span className="flex flex-col gap-4">
          <Skeleton className="h-[26px] w-[52%]" />
          <Skeleton shape="pill" className="h-3 w-full" />
          <span className="flex gap-6">
            <Skeleton className="h-3 w-[150px]" />
            <Skeleton className="h-3 w-[100px]" />
            <Skeleton className="h-3 w-20" />
          </span>
        </span>
        <span className="flex flex-col gap-2.5 border-l border-hairline pl-8 narrow:border-t narrow:border-l-0 narrow:pt-5 narrow:pl-0">
          <Skeleton className="h-3 w-[150px]" />
          <Skeleton className="h-6 w-[190px]" />
          <Skeleton className="h-3 w-[130px]" />
        </span>
      </Card>

      <Card as="div" className="col-span-8 flex flex-col gap-[22px] p-7 narrow:col-span-1 narrow:p-5">
        <span className="flex justify-between">
          <Skeleton className="h-3.5 w-[170px]" />
          <span className="flex gap-3">
            <Skeleton shape="pill" className="h-9 w-[120px]" />
            <Skeleton className="h-3.5 w-24" />
          </span>
        </span>
        <span className="grid grid-cols-4 narrow:grid-cols-1 narrow:gap-4">
          {columns.map((col, i) => (
            <span
              key={i}
              className={cn(
                "flex flex-col gap-3.5 px-[18px] narrow:px-0",
                i === 0 ? "pl-0" : "border-l border-hairline narrow:border-t narrow:border-l-0 narrow:pt-4",
                i === 3 && "pr-0",
              )}
            >
              <Skeleton shape="circle" className="size-3.5" />
              {col.map((w, j) =>
                w === null ? (
                  <span key={j} className="h-2" />
                ) : w === "slot" ? (
                  <Skeleton key={j} className="h-10 w-full" />
                ) : (
                  <Skeleton key={j} className={j === 0 ? "h-3.5" : "h-3"} style={{ width: `${w}%` }} />
                ),
              )}
            </span>
          ))}
        </span>
      </Card>

      <Card as="div" className="col-span-4 flex flex-col gap-1.5 p-7 narrow:col-span-1 narrow:p-5">
        <span className="block pb-3.5">
          <Skeleton className="h-3.5 w-[110px]" />
        </span>
        {[
          [70, 96, 60, true],
          [56, 90, 40, false],
          [62, 92, 44, false],
        ].map(([a, b, c, btn], i) => (
          <span key={i} className="grid grid-cols-[22px_minmax(0,1fr)] gap-3.5 border-t border-hairline py-[18px]">
            <Skeleton shape="circle" className="size-5" />
            <span className="flex flex-col gap-2.5">
              <Skeleton className="h-3.5" style={{ width: `${a}%` }} />
              <Skeleton className="h-3" style={{ width: `${b}%` }} />
              <Skeleton className="h-3" style={{ width: `${c}%` }} />
              {btn && <Skeleton shape="pill" className="h-9 w-[100px]" />}
            </span>
          </span>
        ))}
        <span className="grid grid-cols-[22px_minmax(0,1fr)] gap-3.5 border-t border-hairline pt-[18px]">
          <Skeleton shape="circle" className="size-5" />
          <Skeleton className="h-3 w-[70%]" />
        </span>
      </Card>

      <Card as="div" className="col-span-12 flex flex-col gap-[18px] px-7 py-6 narrow:col-span-1 narrow:p-5">
        <span className="flex justify-between">
          <Skeleton className="h-3.5 w-[100px]" />
          <Skeleton className="h-3 w-[120px]" />
        </span>
        <span className="grid grid-cols-5 gap-4 narrow:grid-cols-1 narrow:gap-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="flex flex-col gap-2.5">
              <Skeleton className="h-3 w-10" />
              <Skeleton className="h-14 w-full" />
            </span>
          ))}
        </span>
      </Card>
    </div>
  );
}
