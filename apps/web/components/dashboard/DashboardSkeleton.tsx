import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder for the stat cards and first row of cards while a dashboard loads. */
export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card
            key={index}
            className="gap-3 border border-slate-200 p-4 shadow-sm ring-0"
          >
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-3 w-32" />
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="gap-4 border border-slate-200 p-5 shadow-sm ring-0 lg:col-span-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-28 w-full" />
        </Card>
        <Card className="gap-4 border border-slate-200 p-5 shadow-sm ring-0">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mx-auto size-28 rounded-full" />
        </Card>
      </div>
    </div>
  );
}
