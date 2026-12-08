"use client";

import { useEffect, useState } from "react";
import { Loader2, Printer, FileText, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { api, ApiError } from "@/lib/api-client";
import type { InvoiceDto, InvoiceGstBreakup, OrderSummaryDto } from "@/types/orders";

function formatMoney(amountRupees: number, _isPaise = false) {
  return Number(amountRupees || 0).toFixed(2);
}

function numberToWordsINR(amount: number): string {
  const n = Math.round(amount);
  if (n <= 0) return "Zero only";
  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const below100 = (x: number) => (x < 20 ? ones[x] : `${tens[Math.floor(x / 10)]}${x % 10 ? " " + ones[x % 10] : ""}`);
  const below1000 = (x: number) =>
    x < 100 ? below100(x) : `${ones[Math.floor(x / 100)]} hundred${x % 100 ? " " + below100(x % 100) : ""}`;
  const parts: string[] = [];
  let rem = n;
  if (rem >= 10000000) { parts.push(`${below1000(Math.floor(rem / 10000000))} crore`); rem %= 10000000; }
  if (rem >= 100000) { parts.push(`${below100(Math.floor(rem / 100000))} lakh`); rem %= 100000; }
  if (rem >= 1000) { parts.push(`${below100(Math.floor(rem / 1000))} thousand`); rem %= 1000; }
  if (rem > 0) parts.push(below1000(rem));
  const text = parts.join(" ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase() + " only";
}

function formatDate(isoOrDate: string | Date | undefined) {
  if (!isoOrDate) return "";
  const d = new Date(isoOrDate);
  if (isNaN(d.getTime())) return "";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}.${month}.${year}`;
}

export function TaxInvoiceDialog({
  open,
  onOpenChange,
  order,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: OrderSummaryDto | null;
}) {
  const [loading, setLoading] = useState(false);
  const [invoice, setInvoice] = useState<InvoiceDto | null>(null);

  useEffect(() => {
    if (!open || !order) {
      setInvoice(null);
      return;
    }

    setLoading(true);
    api
      .get<InvoiceDto>(`/admin/orders/${order.id}/invoice`)
      .then((data) => setInvoice(data))
      .catch((err: unknown) => {
        toast.error(err instanceof ApiError ? err.message : "Failed to load tax invoice");
      })
      .finally(() => setLoading(false));
  }, [open, order]);

  const gstData = invoice?.gstBreakup as InvoiceGstBreakup | undefined;

  function handlePrint() {
    window.print();
  }

  const invoiceDateStr = gstData?.invoiceDateFormatted || formatDate(invoice?.issuedAt || order?.createdAt);

  const due = new Date(invoice?.issuedAt || order?.createdAt || new Date());
  due.setDate(due.getDate() + 7);
  const dueDateStr = gstData?.dueDate || formatDate(due);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-[95vw] sm:w-[90vw] sm:max-w-4xl lg:max-w-5xl max-h-[95vh] overflow-y-auto print:p-0 print:w-full print:max-w-full print:m-0 print:border-none print:shadow-none">
        <DialogHeader className="flex flex-row items-center justify-between border-b pb-3 pr-8 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            <DialogTitle>Tax Invoice #{invoice?.invoiceNumber || "..."}</DialogTitle>
            {gstData?.buyer?.isB2B && (
              <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                B2B Verified
              </Badge>
            )}
          </div>
          <Button
            size="sm"
            onClick={handlePrint}
            disabled={loading || !invoice}
            className="gap-1.5"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </Button>
        </DialogHeader>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm">Fetching Tax Invoice &amp; Tax breakup...</p>
          </div>
        ) : !invoice || !gstData ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2">
            <AlertCircle className="h-8 w-8 text-amber-500" />
            <p className="text-sm">No invoice found for this order.</p>
          </div>
        ) : (
          <div className="overflow-x-auto bg-white p-2 sm:p-6 text-black font-sans print:overflow-visible print:p-0">
            {/* ── Main Outer Border ────────────────────────────────────────── */}
            <div className="min-w-[680px] border-[1.5px] border-black text-[12px] leading-tight text-black bg-white print:min-w-0">
              {/* Header Box */}
              <div className="grid grid-cols-12 border-b-[1.5px] border-black">
                {/* Logo Left */}
                <div className="col-span-7 min-w-0 p-3 flex items-center border-r-[1.5px] border-black">
                  <div className="relative flex h-14 w-48 items-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={gstData.seller?.logoUrl || "/invoice/shinecraft-logo.png"}
                      alt={gstData.seller?.tradeName || gstData.seller?.legalName || "Seller Logo"}
                      className="max-h-14 w-auto max-w-full object-contain object-left"
                    />
                  </div>
                </div>

                {/* Right Meta (Invoice No, Date, Order No, Place of Supply) */}
                <div className="col-span-5 min-w-0 p-3 flex flex-col justify-center space-y-1 text-[12px]">
                  <div className="flex min-w-0">
                    <span className="w-28 shrink-0 font-normal">Invoice No.</span>
                    <span className="w-4 shrink-0">:</span>
                    <span className="min-w-0 break-all font-semibold">{invoice.invoiceNumber}</span>
                  </div>
                  <div className="flex min-w-0">
                    <span className="w-28 shrink-0 font-normal">Invoice Date</span>
                    <span className="w-4 shrink-0">:</span>
                    <span className="min-w-0 break-words">{invoiceDateStr}</span>
                  </div>
                  <div className="flex min-w-0">
                    <span className="w-28 shrink-0 font-normal">Order No.</span>
                    <span className="w-4 shrink-0">:</span>
                    <span className="min-w-0 break-all font-semibold">{invoice.orderNumber || order?.orderNumber || "-"}</span>
                  </div>
                  <div className="flex min-w-0">
                    <span className="w-28 shrink-0 font-normal">Place of Supply</span>
                    <span className="w-4 shrink-0">:</span>
                    <span className="min-w-0 break-words">{gstData.placeOfSupply}</span>
                  </div>
                </div>
              </div>

              {/* Tax Invoice Banner */}
              <div className="bg-[#b3b3b3] border-b-[1.5px] border-black px-3 py-1 font-bold text-white text-[13px] tracking-wide">
                Tax Invoice
              </div>

              {/* Seller and Client Details (2 Columns) */}
              <div className="grid grid-cols-12 border-b-[1.5px] border-black">
                {/* Seller Left */}
                <div className="col-span-6 min-w-0 p-3 border-r-[1.5px] border-black space-y-0.5 break-words">
                  <p className="font-bold text-[13px] mb-1">
                    {gstData.seller?.tradeName || gstData.seller?.legalName || "Shine Craft Technologies"},
                  </p>
                  <p>{gstData.seller?.address || "No. 21, Francis Asisi Street, Kurusukuppam"},</p>
                  <p>
                    {gstData.seller?.city || "Puducherry"} - {gstData.seller?.pincode || "605001"}
                  </p>
                  <p className="pt-1">Contact no: {gstData.seller?.phone || "7200353789"}</p>
                  <p className="break-all">
                    Mail: {gstData.seller?.email || "Solutions@shinecrafttechnologies.com"}
                  </p>
                  <p className="pt-1">GST no: {gstData.seller?.gstin || "34BJVPV4662E1ZM"}</p>
                  <p>State Code: {gstData.seller?.stateCode || "34"}</p>
                </div>

                {/* Client Right */}
                <div className="col-span-6 min-w-0 p-3 space-y-0.5 break-words">
                  <p className="font-bold text-[13px] mb-1">Bill To / Ship To :</p>
                  <p><strong>Customer Name:</strong> {gstData.buyer.companyName || gstData.buyer.name}</p>
                  <p>
                    <strong>Address:</strong> {gstData.buyer.address}
                  </p>
                  <p className="pl-14">
                    {gstData.buyer.city} - {gstData.buyer.pincode}
                  </p>
                  <p className="pt-1"><strong>State Code:</strong> {gstData.buyer.stateCode || "34"}</p>
                  {gstData.buyer.gstin && <p className="break-all"><strong>GST no:</strong> {gstData.buyer.gstin}</p>}
                  {gstData.buyer.phone && <p><strong>Contact No:</strong> {gstData.buyer.phone}</p>}
                </div>
              </div>

              {/* Items Table */}
              <div className="border-b-[1.5px] border-black">
                <table className="w-full border-collapse text-[12px]">
                  <thead>
                    <tr className="border-b-[1.5px] border-black text-center font-normal">
                      <th className="border-r-[1.5px] border-black p-1.5 w-12 font-normal">Sl.no.</th>
                      <th className="border-r-[1.5px] border-black p-1.5 text-left font-normal">Product Description</th>
                      <th className="border-r-[1.5px] border-black p-1.5 w-24 font-normal">HSN Code</th>
                      <th className="border-r-[1.5px] border-black p-1.5 w-16 font-normal">Qty</th>
                      <th className="border-r-[1.5px] border-black p-1.5 w-28 text-right font-normal">Rate</th>
                      <th className="p-1.5 w-36 text-right font-normal">
                        <div>Line Amount in</div>
                        <div>Rupees</div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {gstData.items.map((item, idx) => (
                      <tr key={idx} className="align-top">
                        <td className="border-r-[1.5px] border-black p-1.5 text-center">{idx + 1}</td>
                        <td className="border-r-[1.5px] border-black p-1.5">{item.name}</td>
                        <td className="border-r-[1.5px] border-black p-1.5 text-center">{item.hsnCode || "9983"}</td>
                        <td className="border-r-[1.5px] border-black p-1.5 text-center">{item.qty}</td>
                        <td className="border-r-[1.5px] border-black p-1.5 text-right font-mono">
                          {formatMoney(item.unitPrice, true)}
                        </td>
                        <td className="p-1.5 text-right font-mono">
                          {formatMoney(item.lineTotal, true)}
                        </td>
                      </tr>
                    ))}

                    {/* Empty spacing rows to mimic format if few items */}
                    {gstData.items.length < 4 && (
                      <tr className="h-20">
                        <td className="border-r-[1.5px] border-black"></td>
                        <td className="border-r-[1.5px] border-black"></td>
                        <td className="border-r-[1.5px] border-black"></td>
                        <td className="border-r-[1.5px] border-black"></td>
                        <td className="border-r-[1.5px] border-black"></td>
                        <td></td>
                      </tr>
                    )}

                    {/* Subtotal Row */}
                    <tr className="border-t-[1.5px] border-b-[1.5px] border-black font-normal">
                      <td colSpan={2} className="border-r-[1.5px] border-black p-1.5">
                        Items Subtotal (₹)
                      </td>
                      <td className="border-r-[1.5px] border-black p-1.5"></td>
                      <td className="border-r-[1.5px] border-black p-1.5 text-center">
                        {gstData.items.reduce((sum, item) => sum + item.qty, 0)}
                      </td>
                      <td className="border-r-[1.5px] border-black p-1.5"></td>
                      <td className="p-1.5 text-right font-mono">
                        {formatMoney(gstData.items.reduce((sum, item) => sum + item.lineTotal, 0), true)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Tax & Discount Calculations */}
              <div className="border-b-[1.5px] border-black">
                <table className="w-full border-collapse text-[12px]">
                  <tbody>
                    {gstData.discountAmount > 0 && (
                      <tr>
                        <td className="p-1.5 pl-3">Discount</td>
                        <td className="border-l-[1.5px] border-black p-1.5 w-36 text-right font-mono">
                          -{formatMoney(gstData.discountAmount, true)}
                        </td>
                      </tr>
                    )}

                    <tr>
                      <td className="p-1.5 pl-3">Shipping</td>
                      <td className="border-l-[1.5px] border-black p-1.5 w-36 text-right font-mono">
                        {gstData.shippingFee > 0 ? formatMoney(gstData.shippingFee, true) : "0.00"}
                      </td>
                    </tr>

                    {gstData.platformFee > 0 && (
                      <tr>
                        <td className="p-1.5 pl-3">Platform Fee</td>
                        <td className="border-l-[1.5px] border-black p-1.5 w-36 text-right font-mono">
                          {formatMoney(gstData.platformFee, true)}
                        </td>
                      </tr>
                    )}

                    {/* Taxable Amount */}
                    <tr>
                      <td className="p-1.5 pl-3">Taxable Amount (included in items)</td>
                      <td className="border-l-[1.5px] border-black p-1.5 w-36 text-right font-mono">
                        {formatMoney(gstData.totalTaxableAmount, true)}
                      </td>
                    </tr>

                    {/* GST Breakdown (Intrastate vs Interstate) */}
                    {gstData.isInterState ? (
                      <tr>
                        <td className="p-1.5 pl-3">IGST</td>
                        <td className="border-l-[1.5px] border-black p-1.5 w-36 text-right font-mono">
                          {formatMoney(gstData.totalIgstAmount, true)}
                        </td>
                      </tr>
                    ) : (
                      <>
                        <tr>
                          <td className="p-1.5 pl-3">CGST</td>
                          <td className="border-l-[1.5px] border-black p-1.5 w-36 text-right font-mono">
                            {formatMoney(gstData.totalCgstAmount, true)}
                          </td>
                        </tr>
                        <tr>
                          <td className="p-1.5 pl-3">SGST</td>
                          <td className="border-l-[1.5px] border-black p-1.5 w-36 text-right font-mono">
                            {formatMoney(gstData.totalSgstAmount, true)}
                          </td>
                        </tr>
                      </>
                    )}

                    {(() => {
                      const itemsSub = gstData.items.reduce((sum, item) => sum + item.lineTotal, 0);
                      const computedRounding =
                        gstData.grandTotal -
                        (itemsSub - (gstData.discountAmount || 0) + (gstData.shippingFee || 0) + (gstData.platformFee || 0));
                      return computedRounding !== 0 ? (
                        <tr>
                          <td className="p-1.5 pl-3">Rounding</td>
                          <td className="border-l-[1.5px] border-black p-1.5 w-36 text-right font-mono">
                            {formatMoney(computedRounding, true)}
                          </td>
                        </tr>
                      ) : null;
                    })()}

                    {/* Invoice Amount Final Row */}
                    <tr className="border-t-[2px] border-b-[2px] border-black font-bold text-[14px]">
                      <td className="p-2 pl-3">Invoice Amount (₹)</td>
                      <td className="border-l-[1.5px] border-black p-2 w-36 text-right font-mono">
                        {formatMoney(gstData.grandTotal, true)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Amount in Words */}
              <div className="border-b-[1.5px] border-black p-2.5 pl-3 text-[12px]">
                <strong>Amount in Words:</strong> {numberToWordsINR(gstData.grandTotal)}
              </div>

              {/* Footer 2 Columns */}
              <div className="grid grid-cols-12 min-h-32">
                {/* Left Footer: Declaration & Terms */}
                <div className="col-span-7 min-w-0 p-2.5 border-r-[1.5px] border-black text-[10px] leading-tight space-y-1 break-words">
                  <p>
                    {gstData.seller?.declarationText ||
                      "Certified that the particulars given above are true and correct and the amount shows the actual price of the goods described."}
                  </p>
                  <p className="font-semibold pt-1">Terms and Conditions</p>
                  {(
                    gstData.seller?.termsAndConditions ||
                    "1. Goods once sold are subject to our return & refund policy.\n2. All disputes are subject to Puducherry Jurisdiction."
                  )
                    .split("\n")
                    .map((line) => line.trim())
                    .filter(Boolean)
                    .map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                </div>

                {/* Right Footer: Authorised Signatory */}
                <div className="col-span-5 min-w-0 p-2 flex flex-col justify-between items-center text-center">
                  <p className="font-semibold text-[12px]">
                    For {gstData.seller?.tradeName || gstData.seller?.legalName || "Shine Craft Technologies"}
                  </p>
                  {gstData.seller?.sealUrl || gstData.seller?.signatureUrl ? (
                    <div className="flex h-20 items-center justify-center gap-2 my-1">
                      {gstData.seller?.sealUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={gstData.seller.sealUrl}
                          alt="Company Seal"
                          className="max-h-18 w-auto max-w-[72px] object-contain"
                        />
                      )}
                      {gstData.seller?.signatureUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={gstData.seller.signatureUrl}
                          alt="Authorised Signature"
                          className="max-h-16 w-auto max-w-[96px] object-contain"
                        />
                      )}
                    </div>
                  ) : (
                    <div className="flex h-20 w-32 items-center justify-center my-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/invoice/shinecraft-seal-sign.png"
                        alt="Authorised Signatory & Seal"
                        className="max-h-20 w-auto object-contain"
                      />
                    </div>
                  )}
                  <p className="font-semibold text-[11px]">Authorised Signatory</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
