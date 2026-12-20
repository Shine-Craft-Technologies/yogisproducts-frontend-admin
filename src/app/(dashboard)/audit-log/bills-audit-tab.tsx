"use client";

import { useEffect, useState, useTransition } from "react";
import { format } from "date-fns";
import { Download, FileText } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError, api } from "@/lib/api-client";
import type { OrderSummaryDto } from "@/types/orders";
import { TaxInvoiceDialog } from "../orders/tax-invoice-dialog";

type GroupBy =
  | "customer"
  | "product"
  | "customer_product"
  | "week"
  | "month"
  | "quarter"
  | "year";

type PeriodPreset = "week" | "month" | "quarter" | "year";

interface BillsAuditRow {
  invoiceId: string;
  invoiceNumber: string;
  orderId: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  customerPhone: string;
  issuedAt: string;
  itemsCount: number;
  productsSummary: string;
  subtotal: number;
  discount: number;
  shipping: number;
  platformFee: number;
  gstTotal: number;
  grandTotal: number;
}

interface BillsGroupedRow {
  key: string;
  label: string;
  secondary?: string;
  billCount: number;
  unitsCount: number;
  totalGst: number;
  totalDiscount: number;
  totalSales: number;
  lastPurchasedAt: string;
  detailsSummary: string;
}

interface BillsAuditResponse {
  groupBy: GroupBy;
  summary: {
    totalBills: number;
    totalUnits: number;
    totalSubtotal: number;
    totalDiscount: number;
    totalShipping: number;
    totalGst: number;
    totalSales: number;
  };
  grouped: BillsGroupedRow[];
  bills: BillsAuditRow[];
}

const GROUP_OPTIONS: { value: GroupBy; label: string }[] = [
  { value: "customer", label: "Customer-wise" },
  { value: "product", label: "Product-wise" },
  { value: "customer_product", label: "Customer × Product" },
  { value: "week", label: "Week-wise" },
  { value: "month", label: "Month-wise" },
  { value: "quarter", label: "Quarter-wise" },
  { value: "year", label: "Year-wise" },
];

function formatInr(amount: number) {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

function presetRange(preset: PeriodPreset): { from: string; to: string } {
  const now = new Date();
  const to = now.toISOString().slice(0, 10);
  const from = new Date(now);
  if (preset === "week") from.setDate(now.getDate() - 7);
  if (preset === "month") from.setMonth(now.getMonth() - 1);
  if (preset === "quarter") from.setMonth(now.getMonth() - 3);
  if (preset === "year") from.setFullYear(now.getFullYear() - 1);
  return { from: from.toISOString().slice(0, 10), to };
}

function csvEscape(val: unknown) {
  const s = String(val ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function BillsAuditTab() {
  const [groupBy, setGroupBy] = useState<GroupBy>("customer_product");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [customerInput, setCustomerInput] = useState("");
  const [productInput, setProductInput] = useState("");
  const [customer, setCustomer] = useState("");
  const [product, setProduct] = useState("");

  const [data, setData] = useState<BillsAuditResponse | null>(null);
  const [isLoading, startTransition] = useTransition();
  const [invoiceOrder, setInvoiceOrder] = useState<OrderSummaryDto | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setCustomer(customerInput.trim()), 350);
    return () => clearTimeout(t);
  }, [customerInput]);

  useEffect(() => {
    const t = setTimeout(() => setProduct(productInput.trim()), 350);
    return () => clearTimeout(t);
  }, [productInput]);

  useEffect(() => {
    const controller = new AbortController();
    startTransition(async () => {
      try {
        const res = await api.get<BillsAuditResponse>("/admin/audit-log/bills", {
          groupBy,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          customer: customer || undefined,
          product: product || undefined,
        });
        if (!controller.signal.aborted) setData(res);
      } catch (err) {
        if (!controller.signal.aborted) {
          toast.error(err instanceof ApiError ? err.message : "Failed to load bills audit");
        }
      }
    });
    return () => controller.abort();
  }, [groupBy, dateFrom, dateTo, customer, product]);

  function exportCsv() {
    if (!data) return;
    const headers = [
      "Invoice #",
      "Order #",
      "Date",
      "Customer",
      "Phone",
      "Products",
      "Units",
      "Subtotal",
      "Discount",
      "Shipping",
      "GST",
      "Sales Total",
    ];
    const rows = data.bills.map((b) => [
      b.invoiceNumber,
      b.orderNumber,
      b.issuedAt,
      b.customerName,
      b.customerPhone,
      b.productsSummary,
      b.itemsCount,
      b.subtotal,
      b.discount,
      b.shipping,
      b.gstTotal,
      b.grandTotal,
    ]);
    const csv = [headers, ...rows].map((r) => r.map(csvEscape).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bothivanam-sales-bills-${groupBy}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Report Grouping */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {GROUP_OPTIONS.map((opt) => (
            <Button
              key={opt.value}
              size="sm"
              variant={groupBy === opt.value ? "default" : "outline"}
              onClick={() => setGroupBy(opt.value)}
            >
              {opt.label}
            </Button>
          ))}
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={exportCsv}
          disabled={!data || data.bills.length === 0}
          className="gap-1.5"
        >
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      {/* Period Presets */}
      <div className="flex flex-wrap gap-2">
        {(["week", "month", "quarter", "year"] as const).map((preset) => (
          <Button
            key={preset}
            variant="outline"
            size="sm"
            onClick={() => {
              const { from, to } = presetRange(preset);
              setDateFrom(from);
              setDateTo(to);
            }}
          >
            Past {preset}
          </Button>
        ))}
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setDateFrom("");
            setDateTo("");
          }}
        >
          All time
        </Button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="billsCustomer">Customer / Bill #</Label>
          <Input
            id="billsCustomer"
            placeholder="Name, phone, ORD-, or INV…"
            value={customerInput}
            onChange={(e) => setCustomerInput(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="billsProduct">Product / SKU</Label>
          <Input
            id="billsProduct"
            placeholder="Product name or SKU…"
            value={productInput}
            onChange={(e) => setProductInput(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="billsFrom">From</Label>
          <Input
            id="billsFrom"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="billsTo">To</Label>
          <Input
            id="billsTo"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>
      </div>

      {/* Summary KPIs */}
      {data && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                Total Bills
              </CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold">{data.summary.totalBills}</CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                Units Sold
              </CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold">{data.summary.totalUnits}</CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                Total Sales Amount
              </CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-primary">
              {formatInr(data.summary.totalSales)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                GST Collected / Discounts
              </CardTitle>
            </CardHeader>
            <CardContent className="text-lg font-semibold">
              {formatInr(data.summary.totalGst)}
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                (−{formatInr(data.summary.totalDiscount)} disc.)
              </span>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Grouped Report */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {GROUP_OPTIONS.find((o) => o.value === groupBy)?.label} Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading && !data ? (
            <Skeleton className="h-48 w-full" />
          ) : !data || data.grouped.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No sales bills match these filters.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Group</TableHead>
                  <TableHead className="text-right">Times Bought / Bills</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead>Last Purchased</TableHead>
                  <TableHead className="text-right">GST</TableHead>
                  <TableHead className="text-right">Sales Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.grouped.map((g) => (
                  <TableRow key={g.key}>
                    <TableCell>
                      <div className="font-medium">{g.label}</div>
                      {g.secondary && (
                        <div className="text-xs text-muted-foreground">{g.secondary}</div>
                      )}
                      {g.detailsSummary && groupBy !== "customer_product" && (
                        <div className="mt-0.5 max-w-md truncate text-xs text-muted-foreground">
                          {g.detailsSummary}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono">{g.billCount}</TableCell>
                    <TableCell className="text-right font-mono">{g.unitsCount}</TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {format(new Date(g.lastPurchasedAt), "PP p")}
                    </TableCell>
                    <TableCell className="text-right font-mono">{formatInr(g.totalGst)}</TableCell>
                    <TableCell className="text-right font-mono font-semibold">
                      {formatInr(g.totalSales)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Itemized Bills Ledger */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Bills &amp; Invoices</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading && !data ? (
            <Skeleton className="h-48 w-full" />
          ) : !data || data.bills.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No bills found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Order #</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Products</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Bill</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.bills.map((b) => (
                  <TableRow key={b.invoiceId}>
                    <TableCell className="font-mono text-xs font-medium">
                      {b.invoiceNumber}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{b.orderNumber}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {format(new Date(b.issuedAt), "PP p")}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium">{b.customerName}</div>
                      {b.customerPhone && (
                        <div className="text-xs text-muted-foreground">{b.customerPhone}</div>
                      )}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                      {b.productsSummary}
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold">
                      {formatInr(b.grandTotal)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 gap-1 px-2 text-xs"
                        onClick={() =>
                          setInvoiceOrder({
                            id: b.orderId,
                            orderNumber: b.orderNumber,
                            userId: b.userId,
                            status: "PAID",
                            subtotal: b.subtotal,
                            shippingFee: b.shipping,
                            platformFee: b.platformFee,
                            promoCode: null,
                            promoDiscount: b.discount,
                            gstTotal: b.gstTotal,
                            total: b.grandTotal,
                            currency: "INR",
                            shippingAddress: null,
                            billingAddress: null,
                            b2bDetails: null,
                            lineCount: b.itemsCount,
                            createdAt: b.issuedAt,
                            updatedAt: b.issuedAt,
                            paidAt: b.issuedAt,
                            shippedAt: null,
                            deliveredAt: null,
                            cancelledAt: null,
                            cancelReason: null,
                          })
                        }
                      >
                        <FileText className="h-3.5 w-3.5" /> View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <TaxInvoiceDialog
        open={!!invoiceOrder}
        onOpenChange={(open) => !open && setInvoiceOrder(null)}
        order={invoiceOrder}
      />
    </div>
  );
}
