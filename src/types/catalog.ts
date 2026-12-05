/** Mirrors backend/libs/contracts/src/catalog/patterns.ts. */

export type AttributeValue = string | number | boolean;

export interface AttributeSchemaField {
  key: string;
  label: string;
  type: "select" | "number" | "boolean" | "text";
  options?: string[];
  unit?: string;
}

export interface Gst {
  ratePercent: number;
  inclusive: boolean;
}

export interface ProductInfoSection {
  title: string;
  body: string;
}

export interface ProductFaq {
  question: string;
  answer: string;
}

export interface ManufacturingInfo {
  printTimeBand?: string;
  material?: string;
  care?: string;
}

// ---------------------------------------------------------------------------
// Category
// ---------------------------------------------------------------------------

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  image: string;
  icon: string;
  attributeSchema: AttributeSchemaField[];
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryTreeNode extends Category {
  children: CategoryTreeNode[];
}

export interface CreateCategoryInput {
  slug?: string;
  name: string;
  description?: string;
  image: string;
  icon: string;
  attributeSchema: AttributeSchemaField[];
  parentId?: string;
  sortOrder?: number;
}

export interface UpdateCategoryInput {
  slug?: string;
  name?: string;
  description?: string;
  image?: string;
  icon?: string;
  attributeSchema?: AttributeSchemaField[];
  parentId?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

// ---------------------------------------------------------------------------
// Product
// ---------------------------------------------------------------------------

export interface ProductVariant {
  id: string;
  label: string;
  attributes: Record<string, AttributeValue>;
  priceDelta: number | null;
  image: string | null;
  inStock: boolean;
  sortOrder: number;
}

export interface ProductVariantInput {
  id?: string;
  label: string;
  attributes?: Record<string, AttributeValue>;
  priceDelta?: number;
  image?: string;
  inStock?: boolean;
  sortOrder?: number;
}

export interface ConfiguratorOption {
  id: string;
  label: string;
  image: string | null;
  priceDelta: number | null;
  sortOrder: number;
}

export interface ConfiguratorStep {
  id: string;
  label: string;
  type: "single" | "multi";
  sortOrder: number;
  options: ConfiguratorOption[];
}

export interface ProductConfigurator {
  steps: ConfiguratorStep[];
  personalization: { maxChars?: number; placeholder?: string } | null;
}

export interface ProductSummary {
  id: string;
  slug: string;
  title: string;
  sku: string;
  media: string[];
  basePrice: number;
  currency: string;
  categoryId: string;
  categoryIds: string[];
  rating: number | null;
  reviewCount: number;
  inStock: boolean;
  stockQuantity: number;
  weightGrams?: number | null;
  isActive: boolean;
  isNew: boolean;
  isTopSeller: boolean;
  isFeatured: boolean;
  sortOrder: number;
  gst: Gst | null;
  hsnCode: string | null;
  model3dUrl?: string | null;
}

export interface ProductDetail extends ProductSummary {
  description: string;
  attributes: Record<string, AttributeValue>;
  measurements: Record<string, AttributeValue> | null;
  includes: string[] | null;
  infoSections: ProductInfoSection[] | null;
  faqs: ProductFaq[] | null;
  safetyNotes: string[] | null;
  fulfillment: { type: string; leadTimeDays?: number } | null;
  shippingTimeDays: number | null;
  manufacturingInfo: ManufacturingInfo | null;
  previewPages: string[] | null;
  previewPdf: string | null;
  model3dUrl: string | null;
  /** Manufacturer/assignee email notified on every new order containing this product. */
  assigneeEmail: string | null;
  variants: ProductVariant[];
  configurator: ProductConfigurator | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** POST /admin/products body — mirrors CreateProductDto. */
export interface CreateProductInput {
  slug?: string;
  title: string;
  description: string;
  media: string[];
  basePrice: number;
  currency?: string;
  attributes?: Record<string, AttributeValue>;
  measurements?: Record<string, AttributeValue>;
  gstRatePercent?: number;
  gstInclusive?: boolean;
  hsnCode?: string;
  includes?: string[];
  infoSections?: ProductInfoSection[];
  faqs?: ProductFaq[];
  safetyNotes?: string[];
  fulfillmentType?: string;
  fulfillmentLeadTimeDays?: number;
  shippingTimeDays?: number;
  manufacturingInfo?: ManufacturingInfo;
  previewPages?: string[];
  previewPdf?: string;
  model3dUrl?: string;
  assigneeEmail?: string;
  isNew?: boolean;
  isTopSeller?: boolean;
  isFeatured?: boolean;
  sortOrder?: number;
  inStock?: boolean;
  stockQuantity?: number;
  weightGrams?: number | null;
  isActive?: boolean;
  categoryIds: string[];
  primaryCategoryId: string;
}

/** PATCH /admin/products/:id body — mirrors UpdateProductDto (no category links here). */
export interface UpdateProductInput {
  slug?: string;
  title?: string;
  description?: string;
  media?: string[];
  basePrice?: number;
  currency?: string;
  attributes?: Record<string, AttributeValue>;
  measurements?: Record<string, AttributeValue>;
  gstRatePercent?: number | null;
  gstInclusive?: boolean | null;
  hsnCode?: string | null;
  inStock?: boolean;
  stockQuantity?: number;
  weightGrams?: number | null;
  isActive?: boolean;
  includes?: string[];
  infoSections?: ProductInfoSection[];
  faqs?: ProductFaq[];
  safetyNotes?: string[];
  fulfillmentType?: string;
  fulfillmentLeadTimeDays?: number;
  shippingTimeDays?: number;
  manufacturingInfo?: ManufacturingInfo;
  previewPages?: string[];
  previewPdf?: string;
  model3dUrl?: string;
  assigneeEmail?: string;
  isNew?: boolean;
  isTopSeller?: boolean;
  isFeatured?: boolean;
  sortOrder?: number;
}

// ---------------------------------------------------------------------------
// Kit
// ---------------------------------------------------------------------------

export interface KitSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  image: string;
  badge: string | null;
  isActive: boolean;
  priceOverride?: number | null;
  itemsTotal: number;
  bundlePrice: number;
  savings: number;
}

export interface KitDetail extends KitSummary {
  items: (ProductSummary & { note: string | null; sortOrder: number })[];
}

export interface KitItemInput {
  productId: string;
  sortOrder?: number;
  note?: string;
}

export interface CreateKitInput {
  slug?: string;
  title: string;
  description: string;
  image: string;
  priceOverride?: number;
  badge?: string;
  items: KitItemInput[];
}

export interface UpdateKitInput {
  slug?: string;
  title?: string;
  description?: string;
  image?: string;
  priceOverride?: number | null;
  badge?: string | null;
  isActive?: boolean;
  items?: KitItemInput[];
}

// ---------------------------------------------------------------------------
// Scene / Hotspot
// ---------------------------------------------------------------------------

export interface Hotspot {
  id: string;
  xPct: number;
  yPct: number;
  product: ProductSummary;
}

export interface Scene {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  image: string;
  bundlePriceOverride: number | null;
  isActive: boolean;
}

export interface SceneDetail extends Scene {
  hotspots: Hotspot[];
  itemsTotal: number;
  bundlePrice: number;
  savings: number;
}

export interface HotspotInput {
  productId: string;
  xPct: number;
  yPct: number;
}

export interface CreateSceneInput {
  slug?: string;
  title: string;
  description?: string;
  image: string;
  bundlePriceOverride?: number;
  hotspots: HotspotInput[];
}

export interface UpdateSceneInput {
  slug?: string;
  title?: string;
  description?: string;
  image?: string;
  bundlePriceOverride?: number | null;
  isActive?: boolean;
  hotspots?: HotspotInput[];
}

// ---------------------------------------------------------------------------
// Curation
// ---------------------------------------------------------------------------

export interface Curation {
  id: string;
  slug: string;
  kind: "intention" | "collection";
  name: string;
  description: string | null;
  image: string;
  isActive: boolean;
  sortOrder: number;
  categoryIds: string[];
  productIds: string[];
}

export interface CurationDetail extends Curation {
  products: ProductSummary[];
}

export interface CreateCurationInput {
  slug?: string;
  kind: "intention" | "collection";
  name: string;
  description?: string;
  image: string;
  sortOrder?: number;
  categoryIds?: string[];
  productIds?: string[];
}

export interface UpdateCurationInput {
  slug?: string;
  kind?: "intention" | "collection";
  name?: string;
  description?: string;
  image?: string;
  sortOrder?: number;
  isActive?: boolean;
  categoryIds?: string[];
  productIds?: string[];
}
