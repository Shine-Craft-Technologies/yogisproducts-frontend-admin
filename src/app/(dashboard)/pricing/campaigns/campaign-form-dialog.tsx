"use client";

import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { CalendarIcon, Gift, Home, Loader2, Sparkles, Tag, Upload, X, Zap } from "lucide-react";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { MultiSelectPopover } from "../../catalog/_components/multi-select-popover";
import { ImageUploadInput } from "../../catalog/_components/image-upload-input";
import { useCategories } from "../../catalog/_components/use-categories";
import { useProducts } from "../../catalog/_components/use-products";
import { ApiError, api, uploadMedia } from "@/lib/api-client";
import type { DiscountCampaign } from "@/types/pricing";

function CampaignBannerUpload({
  value,
  onChange,
  label,
  discountText,
}: {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  discountText?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const publicUrl = await uploadMedia(file, "campaign");
      onChange(publicUrl);
      toast.success("Banner image uploaded successfully!");
    } catch {
      toast.error("Failed to upload banner image");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
          e.target.value = "";
        }}
      />

      {value ? (
        <div className="relative group overflow-hidden rounded-xl border border-border bg-muted aspect-[16/9]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt="Campaign banner preview"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="h-7 text-xs bg-black/60 hover:bg-black/80 text-white backdrop-blur-sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              Replace
            </Button>
            <Button
              type="button"
              size="icon"
              variant="destructive"
              className="h-7 w-7 text-xs"
              onClick={() => onChange("")}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="absolute bottom-3 left-3 right-3 text-white">
            <span className="inline-block rounded-full bg-primary/90 px-2 py-0.5 text-[10px] font-bold text-primary-foreground uppercase tracking-wider">
              Storefront Hero Preview
            </span>
            <p className="font-semibold text-sm truncate mt-1">{label || "Campaign Title"}</p>
            {discountText && <p className="text-xs text-white/80">{discountText}</p>}
          </div>
        </div>
      ) : (
        <div
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            "flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border/80 bg-muted/40 p-6 text-center cursor-pointer transition-colors hover:border-primary/50 hover:bg-muted/70",
            uploading && "pointer-events-none opacity-60"
          )}
        >
          {uploading ? (
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          ) : (
            <div className="rounded-full bg-background p-2.5 shadow-xs border border-border">
              <Upload className="h-5 w-5 text-muted-foreground" />
            </div>
          )}
          <div>
            <p className="text-sm font-medium">Click to upload campaign banner image</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              PNG, JPG, or WebP. Displayed on Storefront Homepage Hero &amp; Offer collections.
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2">
        <Input
          placeholder="Or paste image URL (https://…)"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="text-xs h-8"
        />
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-xs shrink-0 text-muted-foreground hover:text-foreground"
            onClick={() => onChange("")}
          >
            Clear
          </Button>
        )}
      </div>
    </div>
  );
}

const campaignSchema = z
  .object({
    label: z.string().min(1, "Label is required"),
    type: z.enum(["PERCENT", "FLAT"]),
    value: z.number().gt(0, "Must be greater than 0"),
    scopeKind: z.enum(["ALL", "CATEGORY", "PRODUCT"]),
    categoryIds: z.array(z.string()),
    productIds: z.array(z.string()),
    imageUrl: z.string().optional(),
    startAt: z.date({ error: "Start date is required" }),
    endAt: z.date({ error: "End date is required" }),
    isActive: z.boolean(),
  })
  .refine((v) => v.type !== "PERCENT" || v.value <= 100, {
    message: "Percentage discount cannot exceed 100%",
    path: ["value"],
  })
  .refine((v) => v.scopeKind !== "CATEGORY" || v.categoryIds.length > 0, {
    message: "Select at least one category",
    path: ["categoryIds"],
  })
  .refine((v) => v.scopeKind !== "PRODUCT" || v.productIds.length > 0, {
    message: "Select at least one product",
    path: ["productIds"],
  });

type CampaignFormValues = z.infer<typeof campaignSchema>;

function toFormValues(campaign?: DiscountCampaign | null): CampaignFormValues {
  return {
    label: campaign?.label ?? "",
    type: campaign?.type ?? "PERCENT",
    value: campaign?.value ?? 0,
    scopeKind: campaign?.scopeKind ?? "ALL",
    categoryIds: campaign?.categoryIds ?? [],
    productIds: campaign?.productIds ?? [],
    imageUrl: campaign?.imageUrl ?? "",
    startAt: campaign?.startAt ? new Date(campaign.startAt) : new Date(),
    endAt: campaign?.endAt ? new Date(campaign.endAt) : new Date(),
    isActive: campaign?.isActive ?? true,
  };
}

export function CampaignFormDialog({
  open,
  onOpenChange,
  campaign,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign: DiscountCampaign | null;
  onSaved: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const isEdit = !!campaign;

  const form = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignSchema),
    defaultValues: toFormValues(campaign),
  });

  useEffect(() => {
    if (open) {
      form.reset(toFormValues(campaign));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, campaign]);

  const scopeKind = form.watch("scopeKind");
  const { categories } = useCategories();
  const { products } = useProducts();
  const categoryOptions = categories.map((c) => ({ value: c.id, label: c.name }));
  const productOptions = products.map((p) => ({ value: p.id, label: p.title, sublabel: p.sku }));

  async function onSubmit(values: CampaignFormValues) {
    setSubmitting(true);
    const payload = {
      label: values.label,
      type: values.type,
      value: values.value,
      scopeKind: values.scopeKind,
      categoryIds: values.scopeKind === "CATEGORY" ? values.categoryIds : undefined,
      productIds: values.scopeKind === "PRODUCT" ? values.productIds : undefined,
      imageUrl: values.imageUrl?.trim() ?? "",
      startAt: values.startAt.toISOString(),
      endAt: values.endAt.toISOString(),
      isActive: values.isActive,
    };
    try {
      if (isEdit) {
        await api.patch(`/admin/campaigns/${campaign.id}`, payload);
        toast.success("Campaign updated");
      } else {
        await api.post("/admin/campaigns", payload);
        toast.success("Campaign created");
      }
      onSaved();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to save campaign");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit campaign" : "New campaign"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <FormField
              control={form.control}
              name="label"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Label</FormLabel>
                  <FormControl>
                    <Input placeholder="Diwali sale" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Banner &amp; Hero Image</FormLabel>
                  <FormControl>
                    <CampaignBannerUpload
                      value={field.value ?? ""}
                      onChange={field.onChange}
                      label={form.watch("label")}
                      discountText={
                        form.watch("value")
                          ? `${form.watch("type") === "PERCENT" ? `${form.watch("value")}% off` : `₹${form.watch("value")} off`}`
                          : undefined
                      }
                    />
                  </FormControl>
                  <FormDescription>
                    Featured in the storefront Homepage Hero and &quot;Shop by Offer&quot; collection row while active. Wide images (16:9 or 21:9) work best.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-xs space-y-2.5">
              <div className="font-semibold text-foreground flex items-center gap-1.5 text-sm">
                <Sparkles className="h-4 w-4 text-primary" /> Storefront Display &amp; Grouping Guide
              </div>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground min-w-[125px] shrink-0">
                    <Home className="h-3.5 w-3.5 text-primary" /> Homepage Hero:
                  </span>
                  <span>When this campaign has an uploaded banner image, it takes over the hero card on the right with a &ldquo;Shop now&rdquo; callout.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground min-w-[125px] shrink-0">
                    <Tag className="h-3.5 w-3.5 text-primary" /> Shop by Offer:
                  </span>
                  <span>Appears in the homepage offer row grouped just like <em>&ldquo;Shop by Intention&rdquo;</em> and <em>&ldquo;Collections&rdquo;</em>.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground min-w-[125px] shrink-0">
                    <Gift className="h-3.5 w-3.5 text-primary" /> Offers Page:
                  </span>
                  <span>Featured under Season sales at <code>/offers</code> with campaign banner, discount tag, and product preview grid.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground min-w-[125px] shrink-0">
                    <Zap className="h-3.5 w-3.5 text-primary" /> Auto Discounts:
                  </span>
                  <span>Products in scope automatically show discounted prices and crossed-out original prices everywhere. No promo code needed!</span>
                </li>
              </ul>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="PERCENT">Percent</SelectItem>
                        <SelectItem value="FLAT">Flat</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="value"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Value</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        max={form.watch("type") === "PERCENT" ? 100 : undefined}
                        step="any"
                        value={field.value}
                        onChange={(e) => field.onChange(e.target.valueAsNumber)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="scopeKind"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Scope</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="ALL">All products</SelectItem>
                      <SelectItem value="CATEGORY">Specific categories</SelectItem>
                      <SelectItem value="PRODUCT">Specific products</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {scopeKind === "CATEGORY" && (
              <FormField
                control={form.control}
                name="categoryIds"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Categories</FormLabel>
                    <FormControl>
                      <MultiSelectPopover
                        options={categoryOptions}
                        selected={field.value}
                        onChange={field.onChange}
                        placeholder="Select categories…"
                      />
                    </FormControl>
                    <FormDescription>
                      The discount applies to every product in these categories.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {scopeKind === "PRODUCT" && (
              <FormField
                control={form.control}
                name="productIds"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Products</FormLabel>
                    <FormControl>
                      <MultiSelectPopover
                        options={productOptions}
                        selected={field.value}
                        onChange={field.onChange}
                        placeholder="Select products…"
                        searchPlaceholder="Search by name or SKU…"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startAt"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Starts at</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={cn(
                              "justify-start text-left font-normal",
                              !field.value && "text-muted-foreground",
                            )}
                          >
                            <CalendarIcon />
                            {field.value ? format(field.value, "PPP") : "Pick a date"}
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={(d) => d && field.onChange(d)}
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="endAt"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Ends at</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={cn(
                              "justify-start text-left font-normal",
                              !field.value && "text-muted-foreground",
                            )}
                          >
                            <CalendarIcon />
                            {field.value ? format(field.value, "PPP") : "Pick a date"}
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={(d) => d && field.onChange(d)}
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <FormLabel className="!mt-0">Active</FormLabel>
                </FormItem>
              )}
            />

            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="animate-spin" />}
                {isEdit ? "Save changes" : "Create campaign"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
