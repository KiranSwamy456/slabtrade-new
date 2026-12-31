import { Skeleton } from "@/components/ui/skeleton";

export function NotificationRowsSkeleton({ count }: { count: number }) {
  return (
    <div role="status" className="divide-y divide-slate-200">
      <span className="sr-only">Loading notifications</span>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="flex gap-3 p-4 @2xl:gap-4 @2xl:px-5">
          <Skeleton className="size-10 shrink-0 rounded-lg @2xl:size-11" />
          <div className="flex-1 space-y-2 py-1">
            <Skeleton className="h-4 w-2/3 max-w-72" />
            <Skeleton className="h-3 w-1/2 max-w-md" />
          </div>
        </div>
      ))}
    </div>
  );
}
