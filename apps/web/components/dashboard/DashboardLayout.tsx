"use client";

import type { ReactNode } from "react";
import { Bell } from "lucide-react";

import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { AppSidebar, type DashboardNavItem } from "./AppSidebar";
import { NotificationBell } from "./notifications/NotificationBell";
import {
  NotificationsProvider,
  useNotifications,
} from "./notifications/NotificationsProvider";
import { useAuthGuard, type RoleName } from "@/lib/auth/auth-guard";
import type { User } from "@/types/auth";

interface DashboardLayoutProps {
  allowedRoles: RoleName[];
  navItems: DashboardNavItem[];
  title: string;
  headerActions?: ReactNode;
  /** Page with all notifications. Leave out for roles that don't get any. */
  notificationsUrl?: string;
  children: ReactNode;
}

export function DashboardLayout({
  allowedRoles,
  navItems,
  title,
  headerActions,
  notificationsUrl,
  children,
}: DashboardLayoutProps) {
  const { user, isLoading, isAuthorized } = useAuthGuard({ allowedRoles });

  if (isLoading) {
    return (
      <div className="dashboard-canvas flex min-h-screen items-center justify-center">
        <div className="w-full max-w-sm space-y-3 px-6">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      </div>
    );
  }

  if (!isAuthorized || !user) {
    return null;
  }

  const layout = (
    <SidebarProvider
      style={{ "--sidebar-width": "14rem" } as React.CSSProperties}
    >
      {notificationsUrl ? (
        <SidebarWithNotifications navItems={navItems} user={user} />
      ) : (
        <AppSidebar navItems={navItems} user={user} />
      )}

      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-4 shadow-sm">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <h1 className="text-sm font-semibold text-slate-900">{title}</h1>

          {(headerActions || notificationsUrl) && (
            <div className="ml-auto flex items-center gap-2">
              {headerActions}
              {notificationsUrl && <NotificationBell />}
            </div>
          )}
        </header>

        <div className="dashboard-canvas flex-1 p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );

  return notificationsUrl ? (
    <NotificationsProvider pageUrl={notificationsUrl}>
      {layout}
    </NotificationsProvider>
  ) : (
    layout
  );
}

/** The Notifications item is the same everywhere, so it is added here. */
function SidebarWithNotifications({
  navItems,
  user,
}: {
  navItems: DashboardNavItem[];
  user: User;
}) {
  const { unreadCount, pageUrl } = useNotifications();

  return (
    <AppSidebar
      navItems={[
        ...navItems,
        {
          title: "Notifications",
          url: pageUrl,
          icon: Bell,
          badge: unreadCount,
          badgeKind: "unread",
        },
      ]}
      user={user}
      notificationsUrl={pageUrl}
    />
  );
}
