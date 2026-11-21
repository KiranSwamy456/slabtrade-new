import type { AdminOrder } from "@/services/order.service";
import type {
  AdminSlabListing,
  SlabApprovalStatus,
} from "@/services/slab.service";
import type { UserListItem } from "@/services/user.service";
import { IN_PROGRESS_STATUSES } from "@/components/dashboard/dashboard-utils";

export type AdminMetrics = {
  totalUsers: number;
  customers: number;
  vendors: number;
  inactiveUsers: number;
  totalListings: number;
  pendingListings: number;
  approvedListings: number;
  rejectedListings: number;
  totalOrders: number;
  activeOrders: number;
  orderValue: number;
};

export type RoleRow = {
  role: string;
  count: number;
};

const ROLES = ["Customer", "Vendor", "Support", "Admin"];

/** Solid chips that read well on top of a slab photo. */
export const APPROVAL_CHIP_STYLES: Record<SlabApprovalStatus, string> = {
  Pending: "bg-amber-500 text-white",
  Approved: "bg-emerald-600 text-white",
  Rejected: "bg-red-600 text-white",
};

function hasRole(user: UserListItem, role: string): boolean {
  return user.role?.name?.toLowerCase() === role.toLowerCase();
}

export function computeAdminMetrics(
  users: UserListItem[],
  listings: AdminSlabListing[],
  orders: AdminOrder[],
): AdminMetrics {
  const countByApproval = (status: SlabApprovalStatus) =>
    listings.filter((listing) => listing.approvalStatus === status).length;

  return {
    totalUsers: users.length,
    customers: users.filter((user) => hasRole(user, "Customer")).length,
    vendors: users.filter((user) => hasRole(user, "Vendor")).length,
    inactiveUsers: users.filter((user) => !user.isActive).length,
    totalListings: listings.length,
    pendingListings: countByApproval("Pending"),
    approvedListings: countByApproval("Approved"),
    rejectedListings: countByApproval("Rejected"),
    totalOrders: orders.length,
    activeOrders: orders.filter((order) =>
      IN_PROGRESS_STATUSES.includes(order.status),
    ).length,
    // Cancelled orders don't count towards order value.
    orderValue: orders
      .filter((order) => order.status !== "Cancelled")
      .reduce((sum, order) => sum + Number(order.totalAmount), 0),
  };
}

export function buildRoleBreakdown(users: UserListItem[]): RoleRow[] {
  return ROLES.map((role) => ({
    role,
    count: users.filter((user) => hasRole(user, role)).length,
  }));
}
