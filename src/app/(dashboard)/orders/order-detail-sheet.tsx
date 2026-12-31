"use client";

import { useState, useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, RefreshCw, AlertTriangle, CheckCircle2, FileText, Building2, Copy, Printer, Truck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TaxInvoiceDialog } from "./tax-invoice-dialog";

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
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { api, ApiError } from "@/lib/api-client";
import {
  ADMIN_UPDATABLE_STATUS_VALUES,
  type AdminUpdatableStatus,
  type OrderDetailDto,
  type OrderSummaryDto,
} from "@/types/orders";
import { StatusBadge, formatDate, formatInr } from "./page";

const statusFormSchema = z.object({
  status: z.enum(ADMIN_UPDATABLE_STATUS_VALUES),
  courierPartner: z.string().optional(),
  trackingId: z.string().optional(),
});
type StatusFormValues = z.infer<typeof statusFormSchema>;

const STATUS_LABEL: Record<AdminUpdatableStatus, string> = {
  paid: "Paid",
  processing: "Processing",
  shipped: "Shipped",
  completed: "Delivered / completed",
  cancelled: "Cancelled",
};

function formatShippingAddressLines(addr: Record<string, unknown>): string[] {
  const str = (key: string) => {
    const val = addr[key];
    return typeof val === "string" && val.trim() ? val.trim() : "";
  };
  const name = str("fullName") || str("name");
  const phone = str("phone");
  const line1 =
    str("addressLine") || str("line1") || str("addressLine1") || str("street");
  const line2 = str("line2") || str("addressLine2") || str("landmark");
  const city = str("city");
  const state = str("state");
  const pincode = str("pincode") || str("postalCode") || str("zip");
  const country = str("country") || "India";

  const cityStatePin = [city, state].filter(Boolean).join(", ") + (pincode ? ` - ${pincode}` : "");
  const lines = [
    name,
    line1,
    line2,
    cityStatePin.trim(),
    country,
    phone ? `Phone: ${phone}` : "",
  ].filter(Boolean);

  if (lines.length === 0) {
    return Object.entries(addr)
      .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "")
      .map(([k, v]) => `${k}: ${String(v)}`);
  }
  return lines;
}

async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function printThermalSticker(
  order: OrderSummaryDto,
  addressLines: string[],
  lines: OrderDetailDto["lines"] | null,
) {
  const win = window.open("", "_blank", "width=420,height=620");
  if (!win) {
    toast.error("Please allow popups to print the shipping sticker");
    return;
  }
  const itemsHtml = (lines ?? [])
    .map(
      (l) =>
        `<tr><td>${escapeHtml(l.name)}</td><td style="text-align:right">×${l.qty}</td></tr>`,
    )
    .join("");
  win.document.write(`<!doctype html>
<html>
<head>
  <title>Shipping Sticker #${escapeHtml(order.orderNumber)}</title>
  <style>
    @page { size: 100mm 150mm; margin: 6mm; }
    body { font-family: Arial, sans-serif; font-size: 12px; color: #000; margin: 0; padding: 8px; }
    .box { border: 2px solid #000; padding: 10px; }
    .hdr { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1.5px solid #000; padding-bottom: 6px; margin-bottom: 8px; }
    .brand { font-weight: 700; font-size: 14px; letter-spacing: 0.5px; }
    .ord { font-weight: 700; font-size: 13px; }
    .lbl { font-size: 10px; text-transform: uppercase; letter-spacing: 0.6px; color: #444; margin-bottom: 3px; }
    .addr { font-size: 13px; line-height: 1.45; font-weight: 600; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 4px; }
    td { padding: 2px 0; border-bottom: 1px dashed #ccc; }
    .foot { margin-top: 10px; padding-top: 6px; border-top: 1.5px solid #000; display: flex; justify-content: space-between; font-weight: 700; font-size: 12px; }
  </style>
</head>
<body>
  <div class="box">
    <div class="hdr">
      <span class="brand">BOTHIVANAM</span>
      <span class="ord">#${escapeHtml(order.orderNumber)}</span>
    </div>
    <div class="lbl">Ship To</div>
    <div class="addr">${addressLines.map(escapeHtml).join("<br/>")}</div>
    ${
      itemsHtml
        ? `<div class="lbl">Items (${order.lineCount})</div><table>${itemsHtml}</table>`
        : ""
    }
    <div class="foot">
      <span>PREPAID</span>
      <span>${new Date(order.createdAt).toLocaleDateString("en-IN")}</span>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`);
  win.document.close();
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

export function OrderDetailSheet({
  order,
  onOpenChange,
  onUpdated,
}: {
  order: OrderSummaryDto | null;
  onOpenChange: (open: boolean) => void;
  onUpdated: (updated: OrderSummaryDto) => void;
}) {
  return (
    <Sheet open={order !== null} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
        {order && (
          <OrderDetailBody key={order.id} order={order} onUpdated={onUpdated} />
        )}
      </SheetContent>
    </Sheet>
  );
}

function OrderDetailBody({
  order,
  onUpdated,
}: {
  order: OrderSummaryDto;
  onUpdated: (updated: OrderSummaryDto) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [refunding, setRefunding] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [refundConfirmOpen, setRefundConfirmOpen] = useState(false);
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
  const [orderDetail, setOrderDetail] = useState<OrderDetailDto | null>(null);
  const [lines, setLines] = useState<OrderDetailDto["lines"] | null>(null);
  const [refundMode, setRefundMode] = useState<"full" | "partial">("full");
  const [selectedRefundLines, setSelectedRefundLines] = useState<string[]>([]);
  const [customRefundRupees, setCustomRefundRupees] = useState<string>("");
  const [refundReason, setRefundReason] = useState<string>("Damaged / defective item");

  useEffect(() => {
    api
      .get<OrderDetailDto>(`/admin/orders/${order.id}`)
      .then((data) => {
        setOrderDetail(data);
        setLines(data.lines);
      })
      .catch(() => {
        // Fallback gracefully if findById isn't reachable
      });
  }, [order.id]);

  const form = useForm<StatusFormValues>({
    resolver: zodResolver(statusFormSchema),
    defaultValues: {
      status: "paid",
      courierPartner: order.courierPartner ?? "",
      trackingId: order.trackingId ?? "",
    },
  });

  const watchedStatus = form.watch("status");

  const computedPartialAmount = (() => {
    if (refundMode === "full") return order.total;
    if (customRefundRupees.trim() !== "") {
      const n = Number(customRefundRupees);
      return Number.isFinite(n) && n > 0 ? Math.min(order.total, Math.round(n)) : 0;
    }
    if (!lines) return 0;
    const sum = lines
      .filter((l) => selectedRefundLines.includes(l.id))
      .reduce((acc, l) => acc + l.lineTotal, 0);
    return Math.min(order.total, sum);
  })();

  async function applyStatusChange(values: StatusFormValues) {
    if (!order) return;
    setSubmitting(true);
    try {
      const updated = await api.patch<OrderDetailDto>(
        `/admin/orders/${order.id}/status`,
        {
          status: values.status,
          ...(values.status === "shipped"
            ? {
                courierPartner: values.courierPartner?.trim() || undefined,
                trackingId: values.trackingId?.trim() || undefined,
              }
            : {}),
        },
      );
      const { lines: updatedLines, ...summary } = updated;
      setOrderDetail(updated);
      setLines(updatedLines);
      onUpdated({ ...summary, lineCount: updatedLines.length });
      toast.success(`Order ${order.orderNumber} updated`);
      setConfirmOpen(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update order status");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRefund() {
    if (!order) return;
    const amountToRefund = computedPartialAmount > 0 ? computedPartialAmount : order.total;
    setRefunding(true);
    try {
      const updated = await api.post<OrderDetailDto>(`/admin/orders/${order.id}/refund`, {
        amount: amountToRefund,
        reason: refundReason.trim() || "Admin manual refund",
      });
      const { lines: updatedLines, ...summary } = updated;
      setOrderDetail(updated);
      setLines(updatedLines);
      onUpdated({ ...summary, lineCount: updatedLines.length });
      toast.success(`Refund recorded for order ${order.orderNumber}`, {
        description: `Order marked as REFUNDED (${formatInr(amountToRefund)})`,
      });
      setRefundConfirmOpen(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to process refund");
    } finally {
      setRefunding(false);
    }
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle>Order {order.orderNumber}</SheetTitle>
        <SheetDescription>Placed {formatDate(order.createdAt)}</SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-4 px-4 pb-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Status</span>
          <StatusBadge status={order.status} />
        </div>

        {/* Cancellation & Manual Refund Card */}
        {order.status === "CANCELLED" && !order.paidAt && (
          <div className="rounded-xl border border-slate-500/30 bg-slate-500/10 p-4">
            <div className="flex items-start gap-2 text-foreground">
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-muted-foreground" />
              <div>
                <p className="text-sm font-semibold">Order Cancelled — No Payment Received</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Reason: {order.cancelReason ?? "Cancelled before payment"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  This order was never paid, so there is nothing to refund.
                </p>
              </div>
            </div>
          </div>
        )}

        {order.status === "CANCELLED" && order.paidAt && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-3">
            <div className="flex items-start gap-2 text-amber-700 dark:text-amber-300">
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold">Order Cancelled by Customer</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Reason: {order.cancelReason ?? "Cancelled before shipment"}
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-background/80 p-2.5 text-xs flex justify-between items-center border border-border">
              <span className="text-muted-foreground">Amount to Refund:</span>
              <span className="font-bold text-sm text-foreground">{formatInr(order.total)}</span>
            </div>

            <Button
              size="sm"
              variant="outline"
              className="w-full border-purple-500/40 text-purple-700 dark:text-purple-300 hover:bg-purple-500/10 font-semibold gap-1.5"
              onClick={() => setRefundConfirmOpen(true)}
              disabled={refunding}
            >
              {refunding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Confirm &amp; Record Manual Refund
            </Button>
          </div>
        )}

        {order.status === "REFUNDED" && (
          <div className="rounded-xl border border-purple-500/30 bg-purple-500/10 p-3 flex items-center gap-2.5 text-purple-700 dark:text-purple-300 text-xs font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Refunded {formatInr(orderDetail?.refundAmount ?? order.refundAmount ?? order.total)}
              {(orderDetail?.cancelReason ?? order.cancelReason) ? ` · ${orderDetail?.cancelReason ?? order.cancelReason}` : ""}.
            </span>
          </div>
        )}

        {(orderDetail?.courierPartner || order.courierPartner || orderDetail?.trackingId || order.trackingId) && (
          <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-sky-800 dark:text-sky-300">
              <Truck className="h-3.5 w-3.5" />
              <span>Shipment Tracking</span>
            </div>
            {(orderDetail?.courierPartner ?? order.courierPartner) && (
              <p className="text-foreground">
                Courier: <span className="font-medium">{orderDetail?.courierPartner ?? order.courierPartner}</span>
              </p>
            )}
            {(orderDetail?.trackingId ?? order.trackingId) && (
              <p className="font-mono text-foreground">
                Tracking ID: <span className="font-semibold">{orderDetail?.trackingId ?? order.trackingId}</span>
              </p>
            )}
          </div>
        )}

        {/* B2B Customer Info Card */}
        {orderDetail?.b2bDetails?.isB2B && (
          <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3.5 space-y-1.5 text-blue-900 dark:text-blue-200">
            <div className="flex items-center gap-2 font-semibold text-xs text-blue-800 dark:text-blue-300">
              <Building2 className="h-4 w-4" />
              <span>B2B Business Order</span>
            </div>
            {orderDetail.b2bDetails.companyName && (
              <p className="text-sm font-bold text-foreground">{orderDetail.b2bDetails.companyName}</p>
            )}
            {orderDetail.b2bDetails.gstin && (
              <p className="font-mono text-xs text-muted-foreground">
                GSTIN: <span className="font-semibold text-foreground">{orderDetail.b2bDetails.gstin}</span>
              </p>
            )}
          </div>
        )}

        {/* Tax Invoice Action */}
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-center gap-2 border-slate-300 font-semibold"
          onClick={() => setInvoiceDialogOpen(true)}
        >
          <FileText className="h-4 w-4 text-primary" />
          View / Print GST Tax Invoice
        </Button>

        <Separator />

        <div>
          <InfoRow label="Customer user ID" value={order.userId ?? "—"} />
          <InfoRow label="Items" value={lines ? lines.length : order.lineCount} />
          <InfoRow label="Subtotal" value={formatInr(order.subtotal)} />
          <InfoRow label="Shipping fee" value={formatInr(order.shippingFee)} />
          <InfoRow label="Platform fee" value={formatInr(order.platformFee)} />
          {order.promoCode && (
            <InfoRow
              label={`Promo (${order.promoCode})`}
              value={`- ${formatInr(order.promoDiscount)}`}
            />
          )}
          <InfoRow label="GST" value={formatInr(order.gstTotal)} />
          <InfoRow label="Total" value={formatInr(order.total)} />
        </div>

        {lines && lines.length > 0 && (
          <>
            <Separator />
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">Line items</span>
              {lines.map((line) => (
                <div key={line.id} className="flex items-start justify-between text-sm py-1 border-b border-border/50 last:border-none">
                  <div>
                    <div className="font-medium text-foreground">
                      {line.name} <span className="text-muted-foreground">× {line.qty}</span>
                    </div>
                    <div className="text-xs text-muted-foreground font-mono mt-0.5 flex gap-2">
                      <span>SKU: {line.sku}</span>
                      {line.hsnCode && (
                        <span className="text-primary font-medium">HSN: {line.hsnCode}</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-medium text-foreground">
                      {formatInr(line.lineTotal)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatInr(line.unitPrice)} × {line.qty}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {order.shippingAddress && (() => {
          const addressLines = formatShippingAddressLines(
            order.shippingAddress as Record<string, unknown>,
          );
          const plainText = addressLines.join("\n");
          return (
            <>
              <Separator />
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">Shipping address</span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="h-7 gap-1 px-2 text-xs"
                      onClick={async () => {
                        const ok = await copyText(plainText);
                        if (ok) toast.success("Shipping address copied");
                        else toast.error("Failed to copy address");
                      }}
                    >
                      <Copy className="h-3 w-3" />
                      Copy
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="h-7 gap-1 px-2 text-xs"
                      onClick={() => printThermalSticker(order, addressLines, lines)}
                    >
                      <Printer className="h-3 w-3" />
                      Sticker
                    </Button>
                  </div>
                </div>
                <div className="mt-1.5 rounded-lg bg-muted p-2.5 text-xs leading-relaxed text-foreground">
                  {addressLines.map((line, idx) => (
                    <div key={idx}>{line}</div>
                  ))}
                </div>
              </div>
            </>
          );
        })()}

        <Separator />

        {order.status !== "CANCELLED" && order.status !== "REFUNDED" && (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(() => setConfirmOpen(true))}
              className="flex flex-col gap-3"
            >
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Update status</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ADMIN_UPDATABLE_STATUS_VALUES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {STATUS_LABEL[s]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {watchedStatus === "shipped" && (
                <div className="space-y-2.5 rounded-lg border bg-muted/40 p-3">
                  <p className="text-xs font-medium text-foreground">Courier &amp; Tracking Details</p>
                  <FormField
                    control={form.control}
                    name="courierPartner"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Courier Partner</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Delhivery, Blue Dart, DTDC" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="trackingId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Tracking ID / AWB</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. AWB123456789" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              )}
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="animate-spin" />}
                Apply status change
              </Button>
            </form>
          </Form>
        )}

        {["PAID", "FULFILLED", "SHIPPED", "DELIVERED"].includes(order.status) && (
          <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-purple-800 dark:text-purple-300">Issue Refund (Full / Partial)</p>
              <div className="flex gap-1">
                <Button
                  type="button"
                  size="xs"
                  variant={refundMode === "full" ? "default" : "outline"}
                  onClick={() => setRefundMode("full")}
                >
                  Full
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant={refundMode === "partial" ? "default" : "outline"}
                  onClick={() => setRefundMode("partial")}
                >
                  Partial
                </Button>
              </div>
            </div>

            {refundMode === "partial" && (
              <div className="space-y-2 text-xs">
                {lines && lines.length > 0 && (
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Select damaged/returned items</Label>
                    {lines.map((l) => (
                      <label key={l.id} className="flex items-center justify-between gap-2 rounded border bg-background px-2 py-1 cursor-pointer">
                        <span className="flex items-center gap-1.5 truncate">
                          <input
                            type="checkbox"
                            checked={selectedRefundLines.includes(l.id)}
                            onChange={(e) => {
                              setCustomRefundRupees("");
                              setSelectedRefundLines((prev) =>
                                e.target.checked ? [...prev, l.id] : prev.filter((id) => id !== l.id),
                              );
                            }}
                          />
                          <span className="truncate">{l.name} × {l.qty}</span>
                        </span>
                        <span className="shrink-0 font-medium">{formatInr(l.lineTotal)}</span>
                      </label>
                    ))}
                  </div>
                )}
                <div>
                  <Label className="text-[11px] text-muted-foreground">Or custom refund amount (₹)</Label>
                  <Input
                    type="number"
                    min="1"
                    placeholder="e.g. 500"
                    value={customRefundRupees}
                    onChange={(e) => setCustomRefundRupees(e.target.value)}
                    className="mt-1 h-8 text-xs"
                  />
                </div>
              </div>
            )}

            <div>
              <Label className="text-[11px] text-muted-foreground">Refund Reason</Label>
              <Input
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Reason (e.g. Damaged item)"
                className="mt-1 h-8 text-xs"
              />
            </div>

            <Button
              size="sm"
              variant="outline"
              className="w-full border-purple-500/40 text-purple-700 dark:text-purple-300 hover:bg-purple-500/10 font-semibold gap-1.5"
              onClick={() => setRefundConfirmOpen(true)}
              disabled={refunding || (refundMode === "partial" && computedPartialAmount <= 0)}
            >
              {refunding ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              Refund {formatInr(computedPartialAmount > 0 ? computedPartialAmount : order.total)}
            </Button>
          </div>
        )}
      </div>

      {/* Status Confirmation Dialog */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change order status?</AlertDialogTitle>
            <AlertDialogDescription>
              This will update the status of order {order.orderNumber} to{" "}
              <strong>{STATUS_LABEL[form.getValues("status")]}</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void applyStatusChange(form.getValues())}
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Manual Refund Confirmation Dialog */}
      <AlertDialog open={refundConfirmOpen} onOpenChange={setRefundConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Manual Refund?</AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 text-xs text-muted-foreground">
              <p>
                You are recording that the refund of{" "}
                <strong>{formatInr(computedPartialAmount > 0 ? computedPartialAmount : order.total)}</strong> for order{" "}
                <strong>{order.orderNumber}</strong> has been issued to the customer.
              </p>
              <p>
                The order status will transition to <strong>REFUNDED</strong> and the customer will be notified.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-purple-600 text-white hover:bg-purple-700"
              onClick={() => void handleRefund()}
            >
              Confirm Refund
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Tax Invoice Dialog Modal */}
      <TaxInvoiceDialog
        open={invoiceDialogOpen}
        onOpenChange={setInvoiceDialogOpen}
        order={order}
      />
    </>
  );
}
