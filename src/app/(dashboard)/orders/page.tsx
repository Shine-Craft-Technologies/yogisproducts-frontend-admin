"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, ApiError, type PaginatedResult } from "@/lib/api-client";
import {
  ORDER_STATUS_VALUES,
  type OrderStatus,
  type OrderSummaryDto,
} from "@/types/orders";
import { OrderDetailSheet } from "./order-detail-sheet";

const PAGE_SIZE = 20;

const STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  PENDING_PAYMENT: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  PAID: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  FULFILLED: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
  SHIPPED: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
  DELIVERED: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  CANCELLED: "bg-destructive/10 text-destructive",
  REFUNDED: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  PAYMENT_FAILED: "bg-destructive/10 text-destructive",
};

function formatStatusLabel(status: string) {
  return status
    .split("_")
    .map((w) => w[0] + w.slice(1).toLowerCase())
    .join(" ");
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge variant="outline" className={STATUS_BADGE_CLASS[status]}>
      {formatStatusLabel(status)}
    </Badge>
  );
}

export function formatInr(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export default function OrdersPage() {
  const [result, setResult] = useState<PaginatedResult<OrderSummaryDto> | null>(null);
  const [isLoading, startTransition] = useTransition();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");
  const [orderNumberInput, setOrderNumberInput] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<OrderSummaryDto | null>(null);

  // Reset to page 1 whenever the server-side filter changes, computed during
  // render (React's recommended alternative to a dedicated reset effect).
  const [appliedStatusFilter, setAppliedStatusFilter] = useState(statusFilter);
  if (appliedStatusFilter !== statusFilter) {
    setAppliedStatusFilter(statusFilter);
    setPage(1);
  }

  useEffect(() => {
    const controller = new AbortController();
    startTransition(async () => {
      try {
        const data = await api.get<PaginatedResult<OrderSummaryDto>>("/admin/orders", {
          page,
          pageSize: PAGE_SIZE,
          status: statusFilter === "all" ? undefined : statusFilter,
        });
        if (!controller.signal.aborted) setResult(data);
      } catch (err) {
        if (!controller.signal.aborted) {
          toast.error(err instanceof ApiError ? err.message : "Failed to load orders");
        }
      }
    });
    return () => controller.abort();
  }, [page, statusFilter]);

  // admin-bff's OrderSearchQueryDto has no order-number field (and its
  // service layer only forwards page/pageSize/status upstream even for the
  // fields it does validate) — order-number search isn't supported
  // server-side, so this filters only the already-loaded page client-side.
  const visibleItems = useMemo(() => {
    if (!result) return [];
    const needle = orderNumberInput.trim().toLowerCase();
    if (!needle) return result.items;
    return result.items.filter((o) => o.orderNumber.toLowerCase().includes(needle));
  }, [result, orderNumberInput]);

  const totalPages = useMemo(
    () => (result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1),
    [result],
  );

  function handleOrderUpdated(updated: OrderSummaryDto) {
    setResult((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((o) => (o.id === updated.id ? updated : o)),
          }
        : prev,
    );
    setSelectedOrder(updated);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
        {result && (
          <span className="text-sm text-muted-foreground">
            {result.total} order{result.total === 1 ? "" : "s"}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Input
          placeholder="Filter this page by order number..."
          value={orderNumberInput}
          onChange={(e) => setOrderNumberInput(e.target.value)}
          className="max-w-xs"
          title="Filters only the currently loaded page — the admin API doesn't support order-number search server-side"
        />
        <Select
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as OrderStatus | "all")}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {ORDER_STATUS_VALUES.map((s) => (
              <SelectItem key={s} value={s}>
                {formatStatusLabel(s)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order #</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Placed</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading &&
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={5}>
                    <Skeleton className="h-6 w-full" />
                  </TableCell>
                </TableRow>
              ))}
            {!isLoading && visibleItems.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                  No orders found.
                </TableCell>
              </TableRow>
            )}
            {!isLoading &&
              visibleItems.map((order) => (
                <TableRow
                  key={order.id}
                  className="cursor-pointer"
                  onClick={() => setSelectedOrder(order)}
                >
                  <TableCell className="font-medium">{order.orderNumber}</TableCell>
                  <TableCell>
                    <StatusBadge status={order.status} />
                  </TableCell>
                  <TableCell>{order.lineCount}</TableCell>
                  <TableCell>{formatInr(order.total)}</TableCell>
                  <TableCell>{formatDate(order.createdAt)}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>

      {result && result.total > 0 && (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (page > 1) setPage((p) => p - 1);
                }}
                aria-disabled={page <= 1}
                className={page <= 1 ? "pointer-events-none opacity-50" : undefined}
              />
            </PaginationItem>
            <PaginationItem>
              <span className="px-2 text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
            </PaginationItem>
            <PaginationItem>
              <PaginationNext
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (result.hasMore) setPage((p) => p + 1);
                }}
                aria-disabled={!result.hasMore}
                className={!result.hasMore ? "pointer-events-none opacity-50" : undefined}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}

      <OrderDetailSheet
        order={selectedOrder}
        onOpenChange={(open: boolean) => {
          if (!open) setSelectedOrder(null);
        }}
        onUpdated={handleOrderUpdated}
      />
    </div>
  );
}
