import { Card } from "@/components/app/ui";
import { Skeleton } from "@/components/ui/skeleton";

// Mirrors admin-loading.html: one full-width table card. The admin screen
// swaps straight to content (no blur-in), per the motion plan.
const ROWS: [number, number][] = [
  [62, 1], [70, 2], [48, 1], [76, 1], [54, 2], [68, 1], [58, 1], [50, 2], [44, 1], [40, 1],
];

export function AdminSkeleton() {
  return (
    <Card as="div" aria-busy="true" aria-label="Loading modules" className="overflow-hidden">
      <div className="flex items-center gap-3 p-4">
        <span className="min-w-0 flex-auto">
          <Skeleton className="h-[42px] w-full" />
        </span>
        <Skeleton className="h-[42px] w-[170px] narrow:w-20" />
      </div>
      <div className="overflow-x-auto">
        <table aria-hidden="true" className="w-full min-w-[640px] border-collapse text-[14px]">
          <thead>
            <tr>
              {["Code", "Title", "Credits", "Year", "Prerequisites", ""].map((h, i) => (
                <th
                  key={i}
                  className="border-b border-edge bg-[#FAFAF9] px-4 py-3 text-left text-[13px] font-semibold text-hint"
                  style={i === 1 ? { width: "34%" } : undefined}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([title, chips], i) => (
              <tr key={i}>
                <td className="h-[49px] border-b border-hairline px-4">
                  <Skeleton className="h-3 w-[70px]" />
                </td>
                <td className="border-b border-hairline px-4">
                  <Skeleton className="h-3" style={{ width: `${title}%` }} />
                </td>
                <td className="border-b border-hairline px-4">
                  <Skeleton className="h-3 w-4" />
                </td>
                <td className="border-b border-hairline px-4">
                  <Skeleton className="h-3 w-4" />
                </td>
                <td className="border-b border-hairline px-4">
                  <span className="flex gap-1.5">
                    {Array.from({ length: chips }, (_, j) => (
                      <Skeleton key={j} shape="pill" className="h-6 w-[72px]" />
                    ))}
                  </span>
                </td>
                <td className="border-b border-hairline px-4 text-right">
                  <span className="inline-block">
                    <Skeleton shape="circle" className="size-6" />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-edge px-4 py-3.5">
        <Skeleton className="h-3 w-[150px]" />
        <span className="flex gap-2">
          <Skeleton shape="pill" className="h-9 w-[90px]" />
          <Skeleton shape="pill" className="h-9 w-16" />
        </span>
      </div>
    </Card>
  );
}
