"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type FieldErrors } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, api } from "@/lib/api-client";
import type {
  AttributeSchemaField,
  Category,
  CreateProductInput,
  ProductDetail,
  ProductFaq,
  ProductSummary,
  ProductVariantInput,
  UpdateProductInput,
} from "@/types/catalog";
import {
  attributesToRows,
  ProductDetailsEditor,
  rowsToAttributes,
  type AttributeRow,
} from "../../_components/attribute-editor";
import { FaqListEditor } from "../../_components/faq-list-editor";
import { MediaListEditor } from "../../_components/media-list-editor";
import { MultiSelectPopover } from "../../_components/multi-select-popover";
import { FileUploadInput } from "../../_components/file-upload-input";
import { ProductVariantsEditor } from "./product-variants-editor";

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z.string().optional(),
  description: z.string().min(1, "Description is required"),
  basePrice: z
    .string()
    .min(1, "Required")
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 0, "Must be 0 or more"),
  currency: z.string().optional(),
  media: z.array(z.string()),
  categoryIds: z.array(z.string()).min(1, "Select at least one category"),
  primaryCategoryId: z.string().min(1, "Choose a primary category"),
  gstEnabled: z.boolean(),
  gstRatePercent: z
    .string()
    .optional()
    .refine(
      (v) => !v || (!Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 100),
      "Must be between 0 and 100",
    ),
  gstInclusive: z.boolean(),
  hsnCode: z.string().optional(),
  isNew: z.boolean(),
  isTopSeller: z.boolean(),
  isFeatured: z.boolean(),
  sortOrder: z.string().optional().refine(
    (value) => !value || (Number.isInteger(Number(value)) && Number(value) >= 0),
    "Enter a whole number zero or greater",
  ),
  isActive: z.boolean(),
  inStock: z.boolean(),
  stockQuantity: z
    .string()
    .min(1, "Required")
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 0, "Must be 0 or more"),
  weightGrams: z
    .string()
    .optional()
    .refine((v) => !v || (!Number.isNaN(Number(v)) && Number(v) >= 0), "Must be 0 or more"),
  previewPdf: z.string().optional(),
  previewPages: z.array(z.string()),
  model3dUrl: z.string().optional(),
  assigneeEmail: z.string().email("Must be a valid email").optional().or(z.literal("")),
  manufacturingPrintTimeBand: z.string().optional(),
  manufacturingMaterial: z.string().optional(),
  manufacturingCare: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function ProductFormDialog({
  open,
  onOpenChange,
  product,
  categories,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Row from the admin list table — full detail is fetched on open when editing. */
  product: ProductSummary | null;
  categories: Category[];
  onSaved: () => void;
}) {
  const isEdit = !!product;
  const [submitting, setSubmitting] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detail, setDetail] = useState<ProductDetail | null>(null);
  const [attributeRows, setAttributeRows] = useState<AttributeRow[]>([]);
  const [faqs, setFaqs] = useState<ProductFaq[]>([]);
  const [variants, setVariants] = useState<ProductVariantInput[]>([]);
  const [variantsDirty, setVariantsDirty] = useState(false);
  const [activeTab, setActiveTab] = useState("basics");
  const [showValidationSummary, setShowValidationSummary] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    shouldFocusError: false,
    defaultValues: {
      title: "",
      slug: "",
      description: "",
      basePrice: "0",
      currency: "INR",
      media: [],
      categoryIds: [],
      primaryCategoryId: "",
      gstEnabled: false,
      gstRatePercent: undefined,
      gstInclusive: false,
      hsnCode: "",
      isNew: false,
      isTopSeller: false,
      isFeatured: false,
      sortOrder: "",
      isActive: true,
      inStock: true,
      stockQuantity: "10",
      weightGrams: "",
      previewPdf: "",
      previewPages: [],
      model3dUrl: "",
      assigneeEmail: "",
      manufacturingPrintTimeBand: "",
      manufacturingMaterial: "",
      manufacturingCare: "",
    },
  });

  function onInvalid(errors: FieldErrors<FormValues>) {
    setShowValidationSummary(true);
    const firstInvalid = Object.keys(errors)[0] as keyof FormValues | undefined;
    if (!firstInvalid) return;

    const tabByField: Partial<Record<keyof FormValues, string>> = {
      title: "basics",
      slug: "basics",
      description: "basics",
      basePrice: "basics",
      currency: "basics",
      stockQuantity: "basics",
      weightGrams: "basics",
      categoryIds: "categories",
      primaryCategoryId: "categories",
      gstRatePercent: "attributes",
      hsnCode: "attributes",
      media: "media",
      previewPdf: "media",
      previewPages: "media",
      model3dUrl: "media",
      assigneeEmail: "basics",
    };
    setActiveTab(tabByField[firstInvalid] ?? "basics");
    requestAnimationFrame(() => form.setFocus(firstInvalid));
  }

  useEffect(() => {
    if (!open) return;
    setActiveTab("basics");
    setShowValidationSummary(false);
    setVariantsDirty(false);
    if (!product) {
      form.reset({
        title: "",
        slug: "",
        description: "",
        basePrice: "0",
        currency: "INR",
        media: [],
        categoryIds: [],
        primaryCategoryId: "",
        gstEnabled: false,
        gstRatePercent: undefined,
        gstInclusive: false,
        hsnCode: "",
        isNew: false,
        isTopSeller: false,
        isFeatured: false,
        sortOrder: "",
        isActive: true,
        inStock: true,
        stockQuantity: "10",
        weightGrams: "",
        previewPdf: "",
        previewPages: [],
        model3dUrl: "",
        assigneeEmail: "",
        manufacturingPrintTimeBand: "",
        manufacturingMaterial: "",
        manufacturingCare: "",
      });
      setAttributeRows([]);
      setFaqs([]);
      setVariants([]);
      setDetail(null);
      return;
    }

    // The admin list endpoint only returns ProductSummaryDto — fetch the
    // public (unauthenticated but harmless) by-id detail route to populate
    // fields the summary doesn't carry (description, attributes, variants…).
    setLoadingDetail(true);
    api
      .get<ProductDetail>(`/products/by-id/${product.id}`)
      .then((data) => {
        setDetail(data);
        setAttributeRows(attributesToRows(data.attributes));
        setFaqs(data.faqs ?? []);
        setVariants(
          data.variants.map((variant, index) => ({
            id: variant.id,
            label: variant.label,
            attributes: variant.attributes,
            priceDelta: variant.priceDelta ?? undefined,
            image: variant.image ?? undefined,
            inStock: variant.inStock,
            sortOrder: index,
          })),
        );
        setVariantsDirty(false);
        form.reset({
          title: data.title,
          slug: data.slug,
          description: data.description,
          basePrice: String(data.basePrice),
          currency: data.currency,
          media: data.media,
          categoryIds: data.categoryIds,
          primaryCategoryId: data.categoryId,
          gstEnabled: !!data.gst,
          gstRatePercent: data.gst ? String(data.gst.ratePercent) : undefined,
          gstInclusive: data.gst?.inclusive ?? false,
          hsnCode: data.hsnCode ?? "",
          isNew: data.isNew,
          isTopSeller: data.isTopSeller,
          isFeatured: data.isFeatured,
          sortOrder: data.sortOrder !== undefined && data.sortOrder !== null ? String(data.sortOrder) : "",
          isActive: data.isActive ?? true,
          inStock: data.inStock ?? true,
          stockQuantity: String(data.stockQuantity ?? 10),
          weightGrams:
            data.weightGrams !== undefined && data.weightGrams !== null
              ? String(data.weightGrams)
              : "",
          previewPdf: data.previewPdf ?? "",
          previewPages: data.previewPages ?? [],
          model3dUrl: data.model3dUrl ?? "",
          assigneeEmail: data.assigneeEmail ?? "",
          manufacturingPrintTimeBand: data.manufacturingInfo?.printTimeBand ?? "",
          manufacturingMaterial: data.manufacturingInfo?.material ?? "",
          manufacturingCare: data.manufacturingInfo?.care ?? "",
        });
      })
      .catch((err: unknown) => {
        toast.error(err instanceof ApiError ? err.message : "Failed to load product detail");
      })
      .finally(() => setLoadingDetail(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, product]);

  async function onSubmit(values: FormValues) {
    setShowValidationSummary(false);
    setSubmitting(true);
    let productDetailsSaved = false;
    try {
      const attributes = rowsToAttributes(attributeRows);
      const stockQty = Math.floor(Number(values.stockQuantity));
      const weightGrams =
        values.weightGrams && values.weightGrams.trim() !== ""
          ? Math.floor(Number(values.weightGrams))
          : null;
      const cleanFaqs = faqs
        .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
        .filter((f) => f.question && f.answer);
      const manufacturingInfo = {
        printTimeBand: values.manufacturingPrintTimeBand?.trim() || undefined,
        material: values.manufacturingMaterial?.trim() || undefined,
        care: values.manufacturingCare?.trim() || undefined,
      };
      const hasManufacturingInfo = Object.values(manufacturingInfo).some(Boolean);

      if (isEdit && product) {
        if (variantsDirty && variants.some((variant) => !variant.label.trim())) {
          setActiveTab("variants");
          toast.error("Give every product option a name before saving.");
          return;
        }
        const body: UpdateProductInput = {
          title: values.title,
          slug: values.slug || undefined,
          description: values.description,
          basePrice: Number(values.basePrice),
          currency: values.currency || undefined,
          media: values.media.filter((u) => u.trim() !== ""),
          attributes,
          faqs: cleanFaqs,
          gstRatePercent: values.gstEnabled ? Number(values.gstRatePercent ?? 0) : null,
          gstInclusive: values.gstEnabled ? values.gstInclusive : null,
          hsnCode: values.hsnCode ? values.hsnCode.trim() : null,
          isNew: values.isNew,
          isTopSeller: values.isTopSeller,
          isFeatured: values.isFeatured,
          sortOrder: values.sortOrder !== "" && values.sortOrder !== undefined ? Number(values.sortOrder) : undefined,
          isActive: values.isActive,
          inStock: stockQty > 0 && values.inStock,
          stockQuantity: stockQty,
          weightGrams,
          previewPdf: values.previewPdf || undefined,
          previewPages: values.previewPages.filter((u) => u.trim() !== ""),
          model3dUrl: values.model3dUrl || undefined,
          assigneeEmail: values.assigneeEmail || undefined,
          manufacturingInfo,
        };
        // UpdateProductDto requires `id` inside the body too (validated before
        // admin-bff's handler injects it from the :id param), not just the URL.
        await api.patch(`/admin/products/${product.id}`, { ...body, id: product.id });
        productDetailsSaved = true;
        if (variantsDirty) {
          const updatedDetail = await api.post<ProductDetail>(
            `/admin/products/${product.id}/variants`,
            {
              id: product.id,
              variants: variants.map((variant, index) => ({
                ...variant,
                label: variant.label.trim(),
                image: variant.image?.trim() || undefined,
                sortOrder: index,
              })),
            },
          );
          setDetail(updatedDetail);
          setVariants(
            updatedDetail.variants.map((variant, index) => ({
              id: variant.id,
              label: variant.label,
              attributes: variant.attributes,
              priceDelta: variant.priceDelta ?? undefined,
              image: variant.image ?? undefined,
              inStock: variant.inStock,
              sortOrder: index,
            })),
          );
          setVariantsDirty(false);
        }
        toast.success("Product updated");
      } else {
        if (variants.some((variant) => !variant.label.trim())) {
          setActiveTab("variants");
          toast.error("Give every product option a name before creating.");
          return;
        }
        const body: CreateProductInput = {
          title: values.title,
          slug: values.slug || undefined,
          description: values.description,
          basePrice: Number(values.basePrice),
          currency: values.currency || undefined,
          media: values.media.filter((u) => u.trim() !== ""),
          attributes,
          faqs: cleanFaqs,
          gstRatePercent: values.gstEnabled ? Number(values.gstRatePercent ?? 0) : undefined,
          gstInclusive: values.gstEnabled ? values.gstInclusive : undefined,
          hsnCode: values.hsnCode ? values.hsnCode.trim() : undefined,
          isNew: values.isNew,
          isTopSeller: values.isTopSeller,
          isFeatured: values.isFeatured,
          sortOrder: values.sortOrder !== "" && values.sortOrder !== undefined ? Number(values.sortOrder) : undefined,
          isActive: values.isActive,
          inStock: stockQty > 0 && values.inStock,
          stockQuantity: stockQty,
          weightGrams,
          previewPdf: values.previewPdf || undefined,
          previewPages: values.previewPages.filter((u) => u.trim() !== ""),
          model3dUrl: values.model3dUrl || undefined,
          assigneeEmail: values.assigneeEmail || undefined,
          manufacturingInfo: hasManufacturingInfo ? manufacturingInfo : undefined,
          categoryIds: values.categoryIds,
          primaryCategoryId: values.primaryCategoryId,
        };
        const created = await api.post<ProductDetail>("/admin/products", body);
        productDetailsSaved = true;
        if (variants.length > 0 && created?.id) {
          await api.post<ProductDetail>(`/admin/products/${created.id}/variants`, {
            id: created.id,
            variants: variants.map((variant, index) => ({
              ...variant,
              label: variant.label.trim(),
              image: variant.image?.trim() || undefined,
              sortOrder: index,
            })),
          });
        }
        toast.success("Product created");
      }
      onOpenChange(false);
      onSaved();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Please try again.";
      toast.error(
        productDetailsSaved
          ? `Product details were saved, but the variants could not be saved. ${message}`
          : `Failed to save product. ${message}`,
      );
    } finally {
      setSubmitting(false);
    }
  }

  const gstEnabled = form.watch("gstEnabled");
  const categoryIds = form.watch("categoryIds");
  const primaryCategoryId = form.watch("primaryCategoryId");
  const primaryCategory = categories.find((category) => category.id === primaryCategoryId);
  const attributeSchema: AttributeSchemaField[] = primaryCategory?.attributeSchema ?? [];
  const categoryOptions = categories.map((c) => ({ value: c.id, label: c.name }));
  const primaryOptions = categories.filter((c) => categoryIds.includes(c.id));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100vw-1rem)] max-w-2xl overflow-y-auto p-4 sm:max-w-2xl sm:p-6">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit product" : "Create product"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Category links are locked after creation. Product options can be edited here."
              : "Set the basics, categories, GST, and media. Product details and variants can be refined after creation."}
          </DialogDescription>
        </DialogHeader>

        {loadingDetail ? (
          <div className="space-y-4 py-4">
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="h-10 w-full rounded-md" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-10 w-full rounded-md" />
            </div>
            <Skeleton className="h-24 w-full rounded-md" />
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="flex flex-col gap-4">
              {showValidationSummary && (
                <p
                  role="alert"
                  className="rounded-md border border-destructive/50 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                >
                  Please fix the highlighted fields before {isEdit ? "saving" : "creating"} the product.
                </p>
              )}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="flex !h-auto w-full flex-wrap justify-start gap-1">
                  <TabsTrigger value="basics">Basics</TabsTrigger>
                  <TabsTrigger value="attributes">Measurements, Info &amp; GST</TabsTrigger>
                  <TabsTrigger value="faqs">
                    FAQs {faqs.length > 0 && `(${faqs.length})`}
                  </TabsTrigger>
                  <TabsTrigger value="media">Media</TabsTrigger>
                  <TabsTrigger value="categories">Categories</TabsTrigger>
                  <TabsTrigger value="variants">
                    Variants {variants.length > 0 && `(${variants.length})`}
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="basics" className="flex flex-col gap-4 pt-2">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title <span aria-hidden="true" className="text-destructive">*</span></FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="slug"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Slug</FormLabel>
                          <FormControl>
                            <Input placeholder="auto from title" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormItem>
                      <FormLabel>SKU</FormLabel>
                      <FormControl>
                        <Input value={detail?.sku ?? "generated on create"} readOnly disabled />
                      </FormControl>
                      <FormDescription>Always server-generated.</FormDescription>
                    </FormItem>
                  </div>
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description <span aria-hidden="true" className="text-destructive">*</span></FormLabel>
                        <FormControl>
                          <Textarea rows={4} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="basePrice"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Base price <span aria-hidden="true" className="text-destructive">*</span></FormLabel>
                          <FormControl>
                            <Input type="number" step="0.01" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="currency"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Currency</FormLabel>
                          <FormControl>
                            <Input placeholder="INR" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-muted/20 p-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="stockQuantity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Stock quantity <span aria-hidden="true" className="text-destructive">*</span></FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={0}
                              step={1}
                              placeholder="10"
                              {...field}
                              onChange={(e) => {
                                field.onChange(e);
                                const num = Number(e.target.value);
                                if (num === 0) {
                                  form.setValue("inStock", false);
                                } else if (num > 0 && !form.getValues("inStock")) {
                                  form.setValue("inStock", true);
                                }
                              }}
                            />
                          </FormControl>
                          <FormDescription>Available inventory units</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="inStock"
                      render={({ field }) => (
                        <FormItem className="flex flex-col justify-center">
                          <FormLabel>Inventory status</FormLabel>
                          <div className="flex items-center gap-2 pt-2">
                            <FormControl>
                              <Switch
                                checked={field.value && Number(form.watch("stockQuantity")) > 0}
                                onCheckedChange={(val) => {
                                  field.onChange(val);
                                  if (!val && Number(form.getValues("stockQuantity")) > 0) {
                                    form.setValue("stockQuantity", "0");
                                  } else if (val && Number(form.getValues("stockQuantity")) <= 0) {
                                    form.setValue("stockQuantity", "10");
                                  }
                                }}
                              />
                            </FormControl>
                            <span className="text-sm font-medium">
                              {field.value && Number(form.watch("stockQuantity")) > 0
                                ? "In stock"
                                : "Out of stock"}
                            </span>
                          </div>
                          <FormDescription>
                            Auto-syncs with stock quantity
                          </FormDescription>
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="weightGrams"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Weight (grams)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="0"
                            step="1"
                            placeholder="e.g. 450"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Product weight in grams used for shipping calculation.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="rounded-xl border border-border p-4 bg-muted/20 space-y-3">
                    <FormField
                      control={form.control}
                      name="isActive"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between">
                          <div className="space-y-0.5">
                            <FormLabel className="text-sm font-semibold">Active in storefront</FormLabel>
                            <FormDescription className="text-xs">
                              Switch OFF to temporarily pause or hide from customers; switch back ON once restocked.
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={(checked) => {
                                field.onChange(checked);
                                if (checked && Number(form.getValues("stockQuantity") ?? 0) > 0) {
                                  form.setValue("inStock", true, { shouldDirty: true });
                                }
                              }}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <div className="flex flex-wrap gap-6 pt-1 border-t border-border/50">
                      <FormField
                        control={form.control}
                        name="isNew"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center gap-2">
                            <FormControl>
                              <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                            <FormLabel className="!mt-0 cursor-pointer">New product</FormLabel>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="isTopSeller"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center gap-2">
                            <FormControl>
                              <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                            <FormLabel className="!mt-0 cursor-pointer">Top seller</FormLabel>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="isFeatured"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center gap-2">
                            <FormControl>
                              <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                            <FormLabel className="!mt-0 cursor-pointer">Featured on homepage</FormLabel>
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="sortOrder"
                      render={({ field }) => (
                        <FormItem className="max-w-xs border-t border-border/50 pt-3">
                          <FormLabel>Display order</FormLabel>
                          <FormControl>
                            <Input type="number" min={0} step={1} placeholder="Set automatically" {...field} />
                          </FormControl>
                          <FormDescription>
                            Lower numbers appear first in product lists and featured sections.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="assigneeEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Manufacturer / assignee email (optional)</FormLabel>
                        <FormDescription>
                          Notified by email every time a new order includes this product.
                        </FormDescription>
                        <FormControl>
                          <Input type="email" placeholder="manufacturer@example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="rounded-lg border border-dashed bg-muted/30 p-3 flex items-center justify-between gap-2 text-xs">
                    <span className="text-muted-foreground">
                      Need to add Measurements (Diameter, Height, Material) or More Info?
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="shrink-0 h-7 text-xs"
                      onClick={() => setActiveTab("attributes")}
                    >
                      Open Measurements &amp; Info
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="attributes" className="flex flex-col gap-4 pt-2">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <FormLabel>Measurements &amp; Product Details</FormLabel>
                      <div className="flex flex-wrap gap-1">
                        {["Diameter", "Height", "Width", "Material", "Origin"].map((preset) => (
                          <Button
                            key={preset}
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
                            onClick={() =>
                              setAttributeRows((prev) => [
                                ...prev,
                                { key: preset, value: "" },
                              ])
                            }
                          >
                            + {preset}
                          </Button>
                        ))}
                      </div>
                    </div>
                    <p className="mb-2 text-sm text-muted-foreground">
                      Enter the details defined for the product&apos;s primary category. They are checked against that category&apos;s field types.
                    </p>
                    <ProductDetailsEditor
                      categoryName={primaryCategory?.name}
                      schema={attributeSchema}
                      rows={attributeRows}
                      onChange={setAttributeRows}
                    />
                  </div>

                  <section className="space-y-4 rounded-lg border p-3">
                    <div>
                      <h3 className="text-sm font-semibold">Manufacturing info</h3>
                      <p className="text-sm text-muted-foreground">
                        Optional details shown in the storefront product details.
                      </p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="manufacturingPrintTimeBand"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Production time</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g. 3–5 days" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="manufacturingMaterial"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Manufacturing material</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g. 3D-printed PLA" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="manufacturingCare"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Care instructions</FormLabel>
                          <FormControl>
                            <Textarea
                              rows={3}
                              placeholder="How to clean, handle, or preserve this product"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </section>

                  <div className="rounded-lg border p-3">
                    <FormField
                      control={form.control}
                      name="gstEnabled"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between">
                          <div>
                            <FormLabel>GST</FormLabel>
                            <FormDescription>
                              Off by default — enable if product is subject to GST.
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={(checked) => {
                                field.onChange(checked);
                                if (checked && Number(form.getValues("stockQuantity") ?? 0) > 0) {
                                  form.setValue("inStock", true, { shouldDirty: true });
                                }
                              }}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    {gstEnabled && (
                      <div className="mt-3 flex items-center gap-4">
                        <FormField
                          control={form.control}
                          name="gstRatePercent"
                          render={({ field }) => (
                            <FormItem className="flex-1">
                              <FormLabel>Rate %</FormLabel>
                              <FormControl>
                                <Input type="number" step="0.01" placeholder="18" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="gstInclusive"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center gap-2 pt-6">
                              <FormControl>
                                <Switch checked={field.value} onCheckedChange={field.onChange} />
                              </FormControl>
                              <FormLabel className="!mt-0">Inclusive</FormLabel>
                            </FormItem>
                          )}
                        />
                      </div>
                    )}
                    <div className="mt-3">
                      <FormField
                        control={form.control}
                        name="hsnCode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>HSN / SAC Code</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g. 998319 or 691200" {...field} />
                            </FormControl>
                            <FormDescription className="text-xs">
                              6-8 digit HSN / SAC classification code used on GST Tax Invoices.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="faqs" className="flex flex-col gap-4 pt-2">
                  <div>
                    <FormLabel>Frequently Asked Questions (FAQs)</FormLabel>
                    <p className="mb-3 text-sm text-muted-foreground">
                      Add questions and answers to address customer queries. These appear under the FAQ accordion tab on the storefront product page.
                    </p>
                    <FaqListEditor faqs={faqs} onChange={setFaqs} />
                  </div>
                </TabsContent>

                <TabsContent value="media" className="flex flex-col gap-4 pt-2">
                  <FormField
                    control={form.control}
                    name="media"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Media URLs</FormLabel>
                        <FormDescription>One row per product image — paste a URL or upload a file.</FormDescription>
                        <FormControl>
                          <MediaListEditor urls={field.value} onChange={field.onChange} scope="product" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="model3dUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>3D model (optional)</FormLabel>
                        <FormDescription>.glb/.gltf/.usdz asset for the storefront&apos;s 3D/AR viewer.</FormDescription>
                        <FormControl>
                          <FileUploadInput
                            value={field.value ?? ""}
                            onChange={field.onChange}
                            scope="model3d"
                            accept=".glb,.gltf,.usdz"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="previewPdf"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preview PDF (Books category)</FormLabel>
                        <FormDescription>Full-book PDF used for the flip-preview reader.</FormDescription>
                        <FormControl>
                          <FileUploadInput
                            value={field.value ?? ""}
                            onChange={field.onChange}
                            scope="document"
                            accept="application/pdf"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="previewPages"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preview page images (Books category)</FormLabel>
                        <FormDescription>
                          Ordered page images shown in the flip-preview reader, front cover first.
                        </FormDescription>
                        <FormControl>
                          <MediaListEditor urls={field.value} onChange={field.onChange} scope="product" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </TabsContent>

                <TabsContent value="categories" className="flex flex-col gap-4 pt-2">
                  <FormField
                    control={form.control}
                    name="categoryIds"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Categories <span aria-hidden="true" className="text-destructive">*</span></FormLabel>
                        <FormControl>
                          <MultiSelectPopover
                            options={categoryOptions}
                            selected={field.value}
                            onChange={(next) => {
                              field.onChange(next);
                              if (!next.includes(form.getValues("primaryCategoryId"))) {
                                form.setValue("primaryCategoryId", next[0] ?? "");
                              }
                            }}
                            placeholder="Select categories…"
                            closeOnSelect
                            disabled={isEdit}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="primaryCategoryId"
                    render={({ field, fieldState }) => (
                      <FormItem>
                        <FormLabel>Primary category <span aria-hidden="true" className="text-destructive">*</span></FormLabel>
                        <div
                          aria-invalid={fieldState.invalid}
                          className={`flex flex-wrap gap-2 rounded-md ${fieldState.invalid ? "border border-destructive p-2" : ""}`}
                        >
                          {primaryOptions.length === 0 && (
                            <span className="text-sm text-muted-foreground">
                              Select at least one category first.
                            </span>
                          )}
                          {primaryOptions.map((c) => (
                            <Badge
                              key={c.id}
                              variant={field.value === c.id ? "default" : "outline"}
                              className={isEdit ? "" : "cursor-pointer"}
                              onClick={() => !isEdit && field.onChange(c.id)}
                            >
                              {c.name}
                            </Badge>
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {isEdit && (
                    <p className="text-xs text-muted-foreground">
                      Category links are locked after creation — the backend&apos;s product
                      update route has no field for them, and the category link/unlink routes
                      aren&apos;t exposed to the admin panel yet.
                    </p>
                  )}
                </TabsContent>

                <TabsContent value="variants" className="pt-2">
                  {isEdit && !detail ? (
                    <p className="text-sm text-muted-foreground">
                      Product options are unavailable because the product details could not be loaded.
                    </p>
                  ) : (
                    <ProductVariantsEditor
                      variants={variants}
                      onChange={(nextVariants) => {
                        setVariants(nextVariants);
                        setVariantsDirty(true);
                      }}
                    />
                  )}
                </TabsContent>
              </Tabs>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting && <Loader2 className="animate-spin" />}
                  {isEdit ? "Save changes" : "Create product"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
