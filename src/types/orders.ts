/**
 * Mirrors backend/apps/order-service/prisma/schema.prisma's `OrderStatus`
 * enum — the real, persisted status values. This is what `GET /admin/orders`
 * (order-service's `adminSearch`, forwarded byte-for-byte through admin-bff
 * and api-gateway) actually returns and what the `status` search filter
 * must be sent as.
 */
export const ORDER_STATUS_VALUES = [
  "DRAFT",
  "PENDING_PAYMENT",
  "PAID",
  "FULFILLED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
  "PAYMENT_FAILED",
] as const;
export type OrderStatus = (typeof ORDER_STATUS_VALUES)[number];

/**
 * Mirrors backend/libs/contracts/src/admin/patterns.ts's `ORDER_STATUS_VALUES`
 * / `OrderStatus` — the *separate*, simplified vocabulary accepted by
 * `PATCH /admin/orders/:id/status` (admin-bff maps these onto the real enum
 * above). Note `REFUNDED` and `PAYMENT_FAILED` are not reachable through this
 * endpoint — admin-bff's `updateStatus` has no mapping for them, and the only
 * other route that could reach `REFUNDED` (`POST /orders/:id/refund` on
 * admin-bff) is not exposed by api-gateway at all.
 */
export const ADMIN_UPDATABLE_STATUS_VALUES = [
  "paid",
  "processing",
  "shipped",
  "completed",
  "cancelled",
] as const;
export type AdminUpdatableStatus = (typeof ADMIN_UPDATABLE_STATUS_VALUES)[number];

/** Mirrors backend/libs/contracts/src/order/patterns.ts's `OrderLineDto`. */
export interface OrderLineDto {
  id: string;
  productId: string;
  variantId: string | null;
  configId: string | null;
  sku: string;
  name: string;
  hsnCode?: string | null;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  gstRatePercent: number | null;
  gstInclusive: boolean | null;
  gstAmount?: number;
}

/**
 * Mirrors backend/libs/contracts/src/order/patterns.ts's `OrderDetailDto`.
 */
export interface OrderDetailDto {
  id: string;
  orderNumber: string;
  userId: string | null;
  status: OrderStatus;
  lines: OrderLineDto[];
  subtotal: number;
  shippingFee: number;
  platformFee: number;
  promoCode: string | null;
  promoDiscount: number;
  gstTotal: number;
  total: number;
  currency: string;
  shippingAddress: Record<string, unknown> | null;
  billingAddress: Record<string, unknown> | null;
  b2bDetails: {
    isB2B?: boolean;
    companyName?: string;
    gstin?: string;
    pan?: string;
  } | null;
  createdAt: string;
  updatedAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  courierPartner?: string | null;
  trackingId?: string | null;
  refundAmount?: number | null;
}

export interface InvoiceSellerDetails {
  legalName: string;
  tradeName?: string;
  address: string;
  city: string;
  state: string;
  stateCode: string;
  pincode: string;
  gstin: string;
  pan: string;
  email: string;
  phone: string;
  logoUrl?: string | null;
  sealUrl?: string | null;
  signatureUrl?: string | null;
  declarationText?: string | null;
  termsAndConditions?: string | null;
}

export interface InvoiceBuyerDetails {
  name: string;
  phone: string;
  contactPerson?: string;
  companyName?: string;
  gstin?: string;
  pan?: string;
  isB2B: boolean;
  address: string;
  city: string;
  state: string;
  stateCode: string;
  pincode: string;
}

export interface InvoiceLineItem {
  id?: string;
  sku: string;
  name: string;
  hsnCode: string | null;
  qty: number;
  ratePercent: number | null;
  inclusive: boolean | null;
  unitPrice: number;
  taxableAmount: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  taxAmount: number;
  lineTotal: number;
}

export interface HsnSummaryItem {
  hsnCode: string;
  taxableAmount: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  totalTax: number;
}

export interface InvoiceGstBreakup {
  isInterState: boolean;
  placeOfSupply: string;
  placeOfSupplyStateCode: string;
  reverseCharge: boolean;
  seller: InvoiceSellerDetails;
  buyer: InvoiceBuyerDetails;
  items: InvoiceLineItem[];
  hsnSummary: HsnSummaryItem[];
  totalTaxableAmount: number;
  totalCgstAmount: number;
  totalSgstAmount: number;
  totalIgstAmount: number;
  totalTaxAmount: number;
  subtotal: number;
  shippingFee: number;
  platformFee: number;
  discountAmount: number;
  commercialRounding?: number;
  totalBeforeRounding?: number;
  clientCode?: string;
  poNumber?: string;
  poDate?: string;
  termsOfPayment?: string;
  dueDate?: string;
  invoiceDateFormatted?: string;
  grandTotal: number;
  grandTotalInWords: string;
}

export interface InvoiceDto {
  id: string;
  orderId: string;
  invoiceNumber: string;
  orderNumber: string;
  gstBreakup: InvoiceGstBreakup | Record<string, unknown>;
  issuedAt: string;
}

/**
 * Mirrors backend/libs/contracts/src/order/patterns.ts's `OrderSummaryDto`
 * (= `OrderDetailDto` minus `lines`, plus `lineCount`). This is the shape
 * returned by `GET /admin/orders` and is all the detail view can show —
 * see `OrderDetailDto`'s note on the missing find-by-id route.
 */
export type OrderSummaryDto = Omit<OrderDetailDto, "lines"> & {
  lineCount: number;
};

/**
 * Query params actually honored end-to-end by `GET /admin/orders`.
 * order-service's `adminSearch` also supports `userId`/`orderNumber`
 * filters, but admin-bff's `OrderSearchQueryDto` has no `orderNumber` field
 * at all (an `orderNumber` param is rejected outright by its whitelist
 * validation), and its service layer forwards only `page`/`pageSize`/
 * `status` upstream even for the fields it does validate (`customerEmail`,
 * `dateFrom`, `dateTo`, `category`, `minTotal`, `maxTotal` are silently
 * dropped) — see admin-bff/src/orders/orders.service.ts's `search()`.
 */
export interface OrderSearchQuery {
  page?: number;
  pageSize?: number;
  status?: OrderStatus;
}
