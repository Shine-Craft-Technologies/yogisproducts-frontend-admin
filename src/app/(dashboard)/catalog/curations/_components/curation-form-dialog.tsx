"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, api } from "@/lib/api-client";
import type {
  Category,
  CreateCurationInput,
  Curation,
  ProductSummary,
  UpdateCurationInput,
} from "@/types/catalog";
import { MultiSelectPopover } from "../../_components/multi-select-popover";
import { ImageUploadInput } from "../../_components/image-upload-input";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().optional(),
  kind: z.enum(["intention", "collection"]),
  description: z.string().optional(),
  image: z.string().min(1, "Image URL is required"),
  categoryIds: z.array(z.string()),
  productIds: z.array(z.string()),
});

type FormValues = z.infer<typeof formSchema>;

export function CurationFormDialog({
  open,
  onOpenChange,
  curation,
  categories,
  products,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  curation: Curation | null;
  categories: Category[];
  products: ProductSummary[];
  onSaved: () => void;
}) {
  const isEdit = !!curation;
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      slug: "",
      kind: "collection",
      description: "",
      image: "",
      categoryIds: [],
      productIds: [],
    },
  });

  useEffect(() => {
    if (!open) return;
    if (!curation) {
      form.reset({
        name: "",
        slug: "",
        kind: "collection",
        description: "",
        image: "",
        categoryIds: [],
        productIds: [],
      });
      return;
    }
    form.reset({
      name: curation.name,
      slug: curation.slug,
      kind: curation.kind,
      description: curation.description ?? "",
      image: curation.image,
      categoryIds: curation.categoryIds,
      productIds: curation.productIds,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, curation]);

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    try {
      if (isEdit && curation) {
        const body: UpdateCurationInput = {
          name: values.name,
          slug: values.slug || undefined,
          kind: values.kind,
          description: values.description || undefined,
          image: values.image,
          categoryIds: values.categoryIds,
          productIds: values.productIds,
        };
        // UpdateCurationDto requires `id` inside the body too, not just the URL.
        await api.patch(`/admin/curations/${curation.id}`, { ...body, id: curation.id });
        toast.success("Shop grouping updated");
      } else {
        const body: CreateCurationInput = {
          name: values.name,
          slug: values.slug || undefined,
          kind: values.kind,
          description: values.description || undefined,
          image: values.image,
          categoryIds: values.categoryIds,
          productIds: values.productIds,
        };
        await api.post("/admin/curations", body);
        toast.success("Shop grouping created");
      }
      onOpenChange(false);
      onSaved();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to save shop grouping");
    } finally {
      setSubmitting(false);
    }
  }

  const categoryOptions = categories.map((c) => ({ value: c.id, label: c.name }));
  const productOptions = products.map((p) => ({ value: p.id, label: p.title, sublabel: p.sku }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit shop grouping" : "Create shop grouping"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name <span aria-hidden="true" className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="kind"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Kind <span aria-hidden="true" className="text-destructive">*</span></FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="intention">Intention</SelectItem>
                        <SelectItem value="collection">Collection</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="slug"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Slug</FormLabel>
                    <FormControl>
                      <Input placeholder="auto from name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="image"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Image URL <span aria-hidden="true" className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <ImageUploadInput value={field.value} onChange={field.onChange} scope="curation" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
                  <FormMessage />
                </FormItem>
              )}
            />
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
                {isEdit ? "Save changes" : "Create shop grouping"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
