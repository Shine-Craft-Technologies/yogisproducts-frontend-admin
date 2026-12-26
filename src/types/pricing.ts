/** Mirrors backend/libs/contracts/src/pricing/patterns.ts's DTOs. */

export type DiscountType = "PERCENT" | "FLAT";
export type DiscountScopeKind = "ALL" | "CATEGORY" | "PRODUCT";

export interface PromoCode {
  id: string;
  code: string;
  label: string;
  type: DiscountType;
  value: number;
  minOrder: number | null;
  startsAt: string | null;
  endsAt: string | null;
  usageLimit: number | null;
  perUserLimit: number | null;
  usedCount: number;
  isActive: boolean;
  isReferralBase: boolean;
}

export interface DiscountCampaign {
  id: string;
  label: string;
  type: DiscountType;
  value: number;
  scopeKind: DiscountScopeKind;
  categoryIds: string[];
  productIds: string[];
  imageUrl: string | null;
  startAt: string;
  endAt: string;
  isActive: boolean;
}

export interface CommerceConfig {
  freeShippingThreshold: number;
  paidShippingFee: number;
  shippingFeePerKg?: number;
  platformFee: number;
  expressFee: number | null;
}

export interface CreatePromoCodeInput {
  code: string;
  label: string;
  type: DiscountType;
  value: number;
  minOrder?: number;
  startsAt?: string;
  endsAt?: string;
  usageLimit?: number | null;
  perUserLimit?: number | null;
  isActive?: boolean;
  isReferralBase?: boolean;
}

export type UpdatePromoCodeInput = Partial<CreatePromoCodeInput>;

export interface CreateDiscountCampaignInput {
  label: string;
  type: DiscountType;
  value: number;
  scopeKind: DiscountScopeKind;
  categoryIds?: string[];
  productIds?: string[];
  /** Empty string clears the image on update. */
  imageUrl?: string;
  startAt: string;
  endAt: string;
  isActive?: boolean;
}

export type UpdateDiscountCampaignInput = Partial<CreateDiscountCampaignInput>;

export interface UpdateCommerceConfigInput {
  freeShippingThreshold?: number;
  paidShippingFee?: number;
  shippingFeePerKg?: number;
  platformFee?: number;
  expressFee?: number;
}
