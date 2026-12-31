"use client";

import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";

import { NavUser } from "./NavUser";

export interface DashboardNavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  /** A count beside the title; hidden at zero. */
  badge?: number;
  /** What the count is. Pending work stands out more than unread news. */
  badgeKind?: "pending" | "unread";
}

interface AppSidebarProps {
  navItems: DashboardNavItem[];
  user: User;
  /** Page with all notifications, for the account menu. */
  notificationsUrl?: string;
}

export function AppSidebar({
  navItems,
  user,
  notificationsUrl,
}: AppSidebarProps) {
  const pathname = usePathname();

  /*
   * Pick the single most specific nav item whose url matches the current
   * path, so a parent route (e.g. "/admin") doesn't also light up when a
   * more specific sibling route (e.g. "/admin/users") is active.
   */
  const activeUrl = navItems.reduce<string | null>((best, item) => {
    const matches =
      pathname === item.url || pathname.startsWith(`${item.url}/`);

    if (!matches) return best;
    if (best === null || item.url.length > best.length) return item.url;
    return best;
  }, null);

  return (
    <Sidebar collapsible="icon">
      {/* Same height and border as the page header, so the two line up. */}
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border px-3 py-0">
        <Link
          href="/"
          aria-label="Slab Trade home"
          className="flex items-center justify-center rounded-md focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
        >
          <Image
            src="/images/logo.png"
            alt="Slab Trade"
            width={1743}
            height={743}
            className="h-8 w-auto brightness-0 group-data-[collapsible=icon]:h-auto group-data-[collapsible=icon]:w-9"
          />
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2 py-3">
        <SidebarGroup className="p-0">
          <SidebarGroupLabel className="h-6 px-2.5 text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
            Menu
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {navItems.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={item.url === activeUrl}
                    tooltip={item.title}
                    className="relative h-9 rounded-lg px-2.5 font-medium text-slate-600 before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-primary before:opacity-0 group-data-[collapsible=icon]:before:hidden [&_svg]:text-slate-400 hover:[&_svg]:text-slate-600 data-[active=true]:bg-primary/10 data-[active=true]:font-semibold data-[active=true]:text-primary data-[active=true]:before:opacity-100 data-[active=true]:hover:bg-primary/10 data-[active=true]:hover:text-primary data-[active=true]:[&_svg]:text-primary"
                  >
                    <Link href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                  {!!item.badge && (
                    <SidebarMenuBadge
                      className={cn(
                        "top-2! right-2 rounded-full px-1.5 font-semibold",
                        item.badgeKind === "unread"
                          ? "bg-primary/10 text-primary!"
                          : "bg-amber-100 text-amber-900!",
                      )}
                    >
                      {item.badge > 99 ? "99+" : item.badge}
                      <span className="sr-only">
                        {" "}
                        {item.badgeKind ?? "pending"}
                      </span>
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <NavUser user={user} notificationsUrl={notificationsUrl} />
      </SidebarFooter>
    </Sidebar>
  );
}
