"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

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
import { Textarea } from "@/components/ui/textarea";
import { ApiError, api } from "@/lib/api-client";
import type { CreateKitInput, KitDetail, KitSummary, ProductSummary, UpdateKitInput } from "@/types/catalog";
import { MultiSelectPopover } from "../../_components/multi-select-popover";
import { ImageUploadInput } from "../../_components/image-upload-input";

function formatInr(rupees: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(rupees);
}

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z.string().optional(),
  description: z.string().min(1, "Description is required"),
  image: z.string().min(1, "Image URL is required"),
  badge: z.string().optional(),
  priceOverride: z.string().optional(),
  productIds: z.array(z.string()).min(1, "Select at least one product"),
});

type FormValues = z.infer<typeof formSchema>;

export function KitFormDialog({
  open,
  onOpenChange,
  kit,
  products,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kit: KitSummary | null;
  products: ProductSummary[];
  onSaved: () => void;
}) {
  const isEdit = !!kit;
  const [submitting, setSubmitting] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      slug: "",
      description: "",
      image: "",
      badge: "",
      priceOverride: "",
      productIds: [],
    },
  });

  useEffect(() => {
    if (!open) return;
    if (!kit) {
      form.reset({
        title: "",
        slug: "",
        description: "",
        image: "",
        badge: "",
        priceOverride: "",
        productIds: [],
      });
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading flag for the async detail fetch below, not a derived render value
    setLoadingDetail(true);
    api
      .get<KitDetail>(`/kits/${kit.slug}`)
      .then((data) => {
        form.reset({
          title: data.title,
          slug: data.slug,
          description: data.description,
          image: data.image,
          badge: data.badge ?? "",
          priceOverride:
            data.priceOverride !== undefined && data.priceOverride !== null
              ? String(data.priceOverride)
              : data.bundlePrice && data.bundlePrice < data.itemsTotal
              ? String(data.bundlePrice)
              : "",
          productIds: data.items.map((i) => i.id),
        });
      })
      .catch((err: unknown) => {
        toast.error(err instanceof ApiError ? err.message : "Failed to load kit detail");
      })
      .finally(() => setLoadingDetail(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, kit]);

  const selectedProductIds = form.watch("productIds") ?? [];
  const enteredPriceOverride = form.watch("priceOverride");
  const selectedItemsTotal = selectedProductIds.reduce((sum, id) => {
    const p = products.find((prod) => prod.id === id);
    return sum + (p ? Number(p.basePrice) : 0);
  }, 0);
  const effectiveBundlePrice =
    enteredPriceOverride && !Number.isNaN(Number(enteredPriceOverride))
      ? Math.min(Number(enteredPriceOverride), selectedItemsTotal)
      : selectedItemsTotal;
  const calculatedSavings = Math.max(0, selectedItemsTotal - effectiveBundlePrice);

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    try {
      const items = values.productIds.map((productId, sortOrder) => ({ productId, sortOrder }));
      const priceOverride =
        values.priceOverride !== "" && values.priceOverride !== undefined
          ? Number(values.priceOverride)
          : null;
      if (isEdit && kit) {
        const body: UpdateKitInput = {
          title: values.title,
          slug: values.slug || undefined,
          description: values.description,
          image: values.image,
          badge: values.badge?.trim() ? values.badge.trim() : null,
          priceOverride,
          items,
        };
        // UpdateKitDto requires `id` inside the body too, not just the URL.
        await api.patch(`/admin/kits/${kit.id}`, { ...body, id: kit.id });
        toast.success("Kit updated");
      } else {
        const body: CreateKitInput = {
          title: values.title,
          slug: values.slug || undefined,
          description: values.description,
          image: values.image,
          badge: values.badge || undefined,
          priceOverride: priceOverride ?? undefined,
          items,
        };
        await api.post("/admin/kits", body);
        toast.success("Kit created");
      }
      onOpenChange(false);
      onSaved();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to save kit");
    } finally {
      setSubmitting(false);
    }
  }

  const productOptions = products.map((p) => ({
    value: p.id,
    label: p.title,
    sublabel: `${p.sku} · ${formatInr(Number(p.basePrice))}`,
  }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit kit" : "Create kit"}</DialogTitle>
        </DialogHeader>
        {loadingDetail ? (
          <div className="space-y-4 py-4">
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-20 w-full rounded-md" />
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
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
              <div className="grid grid-cols-2 gap-4">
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
                <FormField
                  control={form.control}
                  name="badge"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Badge (optional)</FormLabel>
                      <FormControl>
                        <Input
                          placeholder={
                            calculatedSavings > 0
                              ? `Auto: Save ₹${calculatedSavings.toLocaleString("en-IN")}`
                              : "e.g. Bestseller"
                          }
                          {...field}
                        />
                      </FormControl>
                      <FormDescription className="text-xs">
                        {calculatedSavings > 0
                          ? `Leave blank to auto-show "Save ₹${calculatedSavings.toLocaleString("en-IN")}"`
                          : "Leave blank or enter custom badge"}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="image"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Image URL <span aria-hidden="true" className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <ImageUploadInput value={field.value} onChange={field.onChange} scope="kit" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description <span aria-hidden="true" className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <Textarea rows={3} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="rounded-xl border border-border p-4 bg-muted/20 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Items sum ({selectedProductIds.length} items):</span>
                  <span className="font-semibold text-foreground">{formatInr(selectedItemsTotal)}</span>
                </div>
                <FormField
                  control={form.control}
                  name="priceOverride"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bundle price (optional discount override)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="1"
                          min="0"
                          placeholder={`Default: ₹${selectedItemsTotal} (sum of items)`}
                          {...field}
                        />
                      </FormControl>
                      <FormDescription className="text-xs">
                        Set a discounted bundle price. Leave blank to charge the sum of items.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex items-center justify-between border-t border-border/50 pt-2 text-sm">
                  <span className="font-semibold text-foreground">Effective bundle price:</span>
                  <span className="font-display text-base font-bold text-primary">
                    {formatInr(effectiveBundlePrice)}
                  </span>
                </div>
                {calculatedSavings > 0 && (
                  <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    <span>Customer savings:</span>
                    <span>Save {formatInr(calculatedSavings)}</span>
                  </div>
                )}
              </div>
              <FormField
                control={form.control}
                name="productIds"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Items <span aria-hidden="true" className="text-destructive">*</span></FormLabel>
                    <FormDescription>Products included in this kit.</FormDescription>
                    <FormControl>
                      <MultiSelectPopover
                        options={productOptions}
                        selected={field.value}
                        onChange={field.onChange}
                        placeholder="Select products…"
                        searchPlaceholder="Search products…"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting && <Loader2 className="animate-spin" />}
                  {isEdit ? "Save changes" : "Create kit"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
