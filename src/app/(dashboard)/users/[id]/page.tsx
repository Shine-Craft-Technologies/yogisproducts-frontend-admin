"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { ArrowLeft, FileText, Receipt } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError, api, type PaginatedResult } from "@/lib/api-client";
import type { OrderSummaryDto } from "@/types/orders";
import { OrderDetailSheet } from "../../orders/order-detail-sheet";
import { TaxInvoiceDialog } from "../../orders/tax-invoice-dialog";

const PAID_STATUSES = new Set(["PAID", "PROCESSING", "SHIPPED", "COMPLETED", "paid", "processing", "shipped", "completed"]);

function formatInr(amount: number) {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

export default function UserDetailPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const userId = params.id;

  const email = searchParams.get("email") || "";
  const name = searchParams.get("name") || "Customer";
  const role = searchParams.get("role") || "customer";
  const phone = searchParams.get("phone") || "";
  const joined = searchParams.get("joined") || "";

  const [orders, setOrders] = useState<OrderSummaryDto[]>([]);
  const [isLoading, startTransition] = useTransition();
  const [selectedOrder, setSelectedOrder] = useState<OrderSummaryDto | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<OrderSummaryDto | null>(null);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    startTransition(async () => {
      try {
        const res = await api.get<PaginatedResult<OrderSummaryDto>>("/admin/orders", {
          userId,
          pageSize: 50,
        });
        if (!controller.signal.aborted) {
          setOrders(res.items ?? []);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          toast.error(err instanceof ApiError ? err.message : "Failed to load user orders");
        }
      }
    });
    return () => controller.abort();
  }, [userId]);

  const stats = useMemo(() => {
    const paidOrders = orders.filter((o) => PAID_STATUSES.has(o.status));
    const totalSpent = paidOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const totalItems = orders.reduce((s, o) => s + Number(o.lineCount || 0), 0);
    return {
      totalOrders: orders.length,
      paidOrders: paidOrders.length,
      totalSpent,
      totalItems,
    };
  }, [orders]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/users">
              <ArrowLeft className="h-4 w-4" /> Users
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{name}</h1>
            <p className="text-sm text-muted-foreground">
              {email || userId}
              {phone ? ` · ${phone}` : ""}
              {joined ? ` · Joined ${format(new Date(joined), "PP")}` : ""}
            </p>
          </div>
        </div>
        <Badge variant="secondary" className="capitalize">
          {role}
        </Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground">Total Orders</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{stats.totalOrders}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground">Paid / Completed</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{stats.paidOrders}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground">Total Spent</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-primary">
            {formatInr(stats.totalSpent)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground">Total Items</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{stats.totalItems}</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Purchase History, Payments &amp; Invoices</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading && orders.length === 0 ? (
            <Skeleton className="h-48 w-full" />
          ) : orders.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              This user has not placed any orders yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Placed</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Items</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-xs font-medium">
                      {order.orderNumber}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {format(new Date(order.createdAt), "PP p")}
                    </TableCell>
                    <TableCell>
                      <Badge variant={PAID_STATUSES.has(order.status) ? "default" : "secondary"}>
                        {order.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono">{order.lineCount}</TableCell>
                    <TableCell className="text-right font-mono font-semibold">
                      {formatInr(order.total)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 gap-1 px-2 text-xs"
                          onClick={() => setSelectedOrder(order)}
                        >
                          <Receipt className="h-3.5 w-3.5" /> Details &amp; Payment
                        </Button>
                        {PAID_STATUSES.has(order.status) && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 gap-1 px-2 text-xs"
                            onClick={() => setInvoiceOrder(order)}
                          >
                            <FileText className="h-3.5 w-3.5" /> Invoice
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <OrderDetailSheet
        order={selectedOrder}
        onOpenChange={(open) => !open && setSelectedOrder(null)}
        onUpdated={(updated) => {
          setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
          setSelectedOrder(updated);
        }}
      />

      <TaxInvoiceDialog
        open={!!invoiceOrder}
        onOpenChange={(open) => !open && setInvoiceOrder(null)}
        order={invoiceOrder}
      />
    </div>
  );
}
