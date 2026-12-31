"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, Bell, ChevronsUpDown, LogOut } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { authStorage } from "@/lib/auth/auth-storage";
import type { User } from "@/types/auth";

import { ProfileCard } from "./ProfileCard";

const ITEM_CLASS = "gap-2.5 px-2 py-2 pointer-coarse:min-h-11";

/** The signed-in user at the bottom of the sidebar, with the account menu. */
export function NavUser({
  user,
  notificationsUrl,
}: {
  user: User;
  /** Leave out for roles that don't get any. */
  notificationsUrl?: string;
}) {
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();
  const trigger = useRef<HTMLButtonElement>(null);
  const [profileOpen, setProfileOpen] = useState(false);

  const handleLogout = () => {
    authStorage.clear();
    toast.success("Logged out successfully");
    router.replace("/login");
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              ref={trigger}
              size="lg"
              className="rounded-lg bg-sidebar-accent text-sidebar-accent-foreground"
            >
              <UserSummary user={user} />
              <ChevronsUpDown className="ml-auto" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            side={isMobile ? "top" : "right"}
            align="end"
            sideOffset={isMobile ? 4 : 12}
            collisionPadding={8}
            className="w-fit max-w-72 min-w-56"
          >
            <DropdownMenuLabel className="flex items-center gap-2 px-2 py-1.5 font-normal text-foreground">
              <UserSummary user={user} />
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                className={ITEM_CLASS}
                onSelect={() => setProfileOpen(true)}
              >
                <BadgeCheck />
                Profile
              </DropdownMenuItem>
              {notificationsUrl && (
                <DropdownMenuItem asChild className={ITEM_CLASS}>
                  <Link
                    href={notificationsUrl}
                    onClick={() => setOpenMobile(false)}
                  >
                    <Bell />
                    Notifications
                  </Link>
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem className={ITEM_CLASS} onSelect={handleLogout}>
              <LogOut />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Sheet open={profileOpen} onOpenChange={setProfileOpen}>
          <SheetContent
            // The menu item that opened it is gone, so go back to the button.
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              trigger.current?.focus();
            }}
          >
            <SheetHeader>
              <SheetTitle>Profile</SheetTitle>
              <SheetDescription>Your account details.</SheetDescription>
            </SheetHeader>
            <div className="px-4">
              <ProfileCard user={user} />
            </div>
          </SheetContent>
        </Sheet>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

/** Picture, name and email. The same on the button and in the menu. */
function UserSummary({ user }: { user: User }) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ");
  const initials = (user.firstName?.[0] ?? "") + (user.lastName?.[0] ?? "");

  return (
    <>
      <Avatar className="rounded-lg after:rounded-lg">
        {user.profileImage && (
          <AvatarImage src={user.profileImage} alt="" className="rounded-lg" />
        )}
        <AvatarFallback className="rounded-lg bg-primary text-xs font-semibold text-primary-foreground">
          {initials.toUpperCase() || "?"}
        </AvatarFallback>
      </Avatar>
      <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
        <span className="truncate font-semibold">{name}</span>
        <span className="truncate text-xs">{user.email}</span>
      </div>
    </>
  );
}
