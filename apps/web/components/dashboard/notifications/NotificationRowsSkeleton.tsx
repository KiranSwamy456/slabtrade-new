import { Skeleton } from "@/components/ui/skeleton";

export function NotificationRowsSkeleton({ count }: { count: number }) {
  return (
    <div role="status" className="divide-y divide-slate-200">
      <span className="sr-only">Loading notifications</span>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="flex gap-3 p-4">
          <Skeleton className="size-10 shrink-0 rounded-lg" />
          <div className="flex-1 space-y-2 py-1">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
