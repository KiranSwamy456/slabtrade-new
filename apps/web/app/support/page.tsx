"use client";

import { useAuthGuard } from "@/lib/auth/auth-guard";
import { DashboardHero } from "@/components/dashboard/DashboardHero";
import { ProfileCard } from "@/components/dashboard/ProfileCard";

export default function SupportPage() {
  const { user } = useAuthGuard({ allowedRoles: ["support"] });

  if (!user) {
    return null;
  }

  return (
    <div className="space-y-6">
      <DashboardHero
        firstName={user.firstName}
        subtitle="Welcome to your Slab Trade support workspace."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <ProfileCard user={user} />
      </div>
    </div>
  );
}
