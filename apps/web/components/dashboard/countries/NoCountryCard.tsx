import Link from "next/link";
import { MapPinOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/** For a vendor with no registered country, who can't upload until it is set. */
export function NoCountryCard() {
  return (
    <Card className="items-center gap-2 border border-amber-200 bg-amber-50/60 px-6 py-14 text-center shadow-none ring-0">
      <MapPinOff className="size-7 text-amber-700" />
      <h2 className="text-lg font-semibold text-slate-900">
        Your country isn&apos;t set
      </h2>
      <p className="max-w-md text-sm text-slate-600">
        Please contact support. You can upload slabs as soon as it&apos;s set.
        Your existing slabs and orders aren&apos;t affected.
      </p>
      <Button asChild className="mt-2">
        <Link href="/contact">Contact support</Link>
      </Button>
    </Card>
  );
}
