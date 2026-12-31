"use client";

import { useMemo, useState } from "react";
import {
  type ColumnDef,
  type SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MoreVertical,
  PackageCheck,
  Search,
  Truck,
  X,
  type LucideIcon,
} from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import type { AdminOrder, OrderStatus } from "@/services/order.service";

const STATUS_BADGE_STYLES: Record<OrderStatus, string> = {
  Pending: "bg-amber-50 text-amber-700",
  Confirmed: "bg-blue-50 text-blue-700",
  Shipped: "bg-violet-50 text-violet-700",
  Delivered: "bg-emerald-50 text-emerald-700",
  Cancelled: "bg-red-50 text-red-700",
};

const PAGE_SIZE = 10;

function SortableHeader({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-3 h-8 px-3"
      onClick={onClick}
    >
      {label}
      <ArrowUpDown className="ml-1.5 size-3.5" />
    </Button>
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

type OrderAction = {
  status: OrderStatus;
  label: string;
  icon: LucideIcon;
  question: string;
  /** Follows "Order SLB-XXXX". */
  effect: string;
  confirm: string;
  destructive?: boolean;
};

/** What an admin can do next, by the order's current status. */
const NEXT_ACTIONS: Partial<Record<OrderStatus, OrderAction[]>> = {
  Pending: [
    {
      status: "Confirmed",
      label: "Accept order",
      icon: Check,
      question: "Accept this order?",
      effect: "will show as confirmed.",
      confirm: "Yes, accept",
    },
    {
      status: "Cancelled",
      label: "Reject order",
      icon: X,
      question: "Reject this order?",
      effect: "will be cancelled.",
      confirm: "Yes, reject",
      destructive: true,
    },
  ],
  Confirmed: [
    {
      status: "Shipped",
      label: "Mark as shipped",
      icon: Truck,
      question: "Mark this order as shipped?",
      effect: "will show as shipped.",
      confirm: "Yes, it has shipped",
    },
  ],
  Shipped: [
    {
      status: "Delivered",
      label: "Mark as delivered",
      icon: PackageCheck,
      question: "Mark this order as delivered?",
      effect: "will show as delivered. You can't change it after this.",
      confirm: "Yes, it was delivered",
    },
  ],
};

function OrderActionsCell({
  order,
  onUpdateStatus,
}: {
  order: AdminOrder;
  onUpdateStatus: UpdateStatus;
}) {
  // Kept while the dialog closes, so its text doesn't change or disappear.
  const [action, setAction] = useState<OrderAction | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const actions = NEXT_ACTIONS[order.status] ?? [];

  const handleConfirm = async () => {
    if (!action) {
      return;
    }

    setBusy(true);

    try {
      await onUpdateStatus(order, action.status);
    } finally {
      setBusy(false);
      setOpen(false);
    }
  };

  return (
    <>
      {actions.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="ml-auto">
              <MoreVertical className="size-4" />
              <span className="sr-only">
                Open actions for {order.orderNumber}
              </span>
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="min-w-40">
            {actions.map((item) => (
              <DropdownMenuItem
                key={item.status}
                variant={item.destructive ? "destructive" : "default"}
                className="text-xs"
                onClick={() => {
                  setAction(item);
                  setOpen(true);
                }}
              >
                <item.icon />
                {item.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <span className="text-slate-500">Done</span>
      )}

      <AlertDialog
        open={open}
        onOpenChange={(next) => !next && !busy && setOpen(false)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{action?.question}</AlertDialogTitle>
            <AlertDialogDescription>
              Order {order.orderNumber} {action?.effect} The customer and vendor
              will be notified.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void handleConfirm();
              }}
              disabled={busy}
              className={cn(
                action?.destructive &&
                  "bg-red-600 text-white hover:bg-red-600/90",
              )}
            >
              {busy && <Loader2 className="size-3.5 animate-spin" />}
              {action?.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

type UpdateStatus = (order: AdminOrder, status: OrderStatus) => Promise<void>;

interface OrdersDataTableProps {
  orders: AdminOrder[];
  onUpdateStatus: UpdateStatus;
}

export function OrdersDataTable({
  orders,
  onUpdateStatus,
}: OrdersDataTableProps) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: "createdAt", desc: true },
  ]);
  const [globalFilter, setGlobalFilter] = useState("");

  const columns = useMemo<ColumnDef<AdminOrder>[]>(
    () => [
      {
        accessorKey: "orderNumber",
        header: ({ column }) => (
          <SortableHeader
            label="Order #"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          />
        ),
        cell: ({ getValue }) => (
          <span className="font-medium text-slate-900">
            {getValue<string>()}
          </span>
        ),
      },
      {
        id: "customer",
        accessorFn: (order) =>
          `${order.customer.firstName} ${order.customer.lastName ?? ""}`.trim(),
        header: ({ column }) => (
          <SortableHeader
            label="Customer"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          />
        ),
        cell: ({ row }) => {
          const { customer } = row.original;
          return (
            <div>
              <p className="font-medium text-slate-900">
                {customer.firstName} {customer.lastName}
              </p>
              <p className="text-xs text-slate-500">{customer.email}</p>
            </div>
          );
        },
      },
      {
        id: "items",
        accessorFn: (order) => order.items.length,
        header: "Items",
        cell: ({ row }) => {
          const { items } = row.original;
          return (
            <span className="text-slate-700">
              {items.map((item) => item.materialName).join(", ")}
            </span>
          );
        },
      },
      {
        accessorKey: "totalAmount",
        header: ({ column }) => (
          <SortableHeader
            label="Total"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          />
        ),
        cell: ({ getValue }) => (
          <span className="font-medium text-slate-900">
            ${getValue<number>().toFixed(2)}
          </span>
        ),
      },
      {
        accessorKey: "paymentMethod",
        header: "Payment",
        cell: ({ getValue }) => (
          <Badge variant="outline" className="text-slate-600">
            {getValue<string>()}
          </Badge>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ getValue }) => {
          const status = getValue<OrderStatus>();
          return (
            <Badge
              variant="secondary"
              className={STATUS_BADGE_STYLES[status] ?? "bg-slate-100 text-slate-700"}
            >
              {status}
            </Badge>
          );
        },
      },
      {
        accessorKey: "createdAt",
        header: ({ column }) => (
          <SortableHeader
            label="Date"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          />
        ),
        cell: ({ getValue }) => (
          <span className="text-slate-500">
            {formatDate(getValue<string>())}
          </span>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <OrderActionsCell
            order={row.original}
            onUpdateStatus={onUpdateStatus}
          />
        ),
      },
    ],
    [onUpdateStatus],
  );

  const table = useReactTable({
    data: orders,
    columns,
    state: {
      sorting,
      globalFilter,
    },
    initialState: {
      pagination: {
        pageSize: PAGE_SIZE,
      },
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: (row, _columnId, filterValue) => {
      const search = String(filterValue).toLowerCase();
      const order = row.original;

      return [
        order.orderNumber,
        order.customer.firstName,
        order.customer.lastName,
        order.customer.email,
        order.status,
        ...order.items.map((item) => item.materialName),
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(search));
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const filteredCount = table.getFilteredRowModel().rows.length;
  const pageCount = table.getPageCount();
  const currentPage = table.getState().pagination.pageIndex + 1;

  return (
    <Card className="gap-0 border border-slate-200 p-4 shadow-sm ring-0">
      <div className="flex justify-end">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search orders..."
            value={globalFilter}
            onChange={(event) => setGlobalFilter(event.target.value)}
            className="h-9 pl-9"
          />
        </div>
      </div>

      <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-white">
        <Table className="text-xs">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-sm text-slate-500"
                >
                  No orders found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <p className="text-xs text-slate-500">
          {filteredCount} of {orders.length} order{orders.length === 1 ? "" : "s"}
        </p>

        {pageCount > 1 && (
          <div className="flex items-center gap-3">
            <p className="text-xs text-slate-500">
              Page {currentPage} of {pageCount}
            </p>

            <div className="flex gap-1.5">
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
