import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/** Shown in place of content that failed to load. */
export function LoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <Card
      role="alert"
      className="items-center gap-3 border border-slate-200 px-6 py-12 text-center shadow-sm ring-0"
    >
      <p className="text-sm text-slate-700">{message}</p>
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </Card>
  );
}
