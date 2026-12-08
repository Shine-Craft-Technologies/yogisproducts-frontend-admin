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
  AttributeSchemaField,
  Category,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "@/types/catalog";
import { AttributeSchemaEditor } from "./attribute-schema-editor";
import { ImageUploadInput } from "../../_components/image-upload-input";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().optional(),
  description: z.string().optional(),
  image: z.string().min(1, "Image URL is required"),
  icon: z.string().min(1, "Icon is required"),
  parentId: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const NONE = "__none__";

export function CategoryFormDialog({
  open,
  onOpenChange,
  category,
  categories,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
  categories: Category[];
  onSaved: () => void;
}) {
  const isEdit = !!category;
  const [submitting, setSubmitting] = useState(false);
  const [attributeSchema, setAttributeSchema] = useState<AttributeSchemaField[]>([]);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", slug: "", description: "", image: "", icon: "", parentId: NONE },
  });

  useEffect(() => {
    if (!open) return;
    if (!category) {
      form.reset({ name: "", slug: "", description: "", image: "", icon: "", parentId: NONE });
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resetting form-local state to match the dialog's target on open/switch, not a derived render value
      setAttributeSchema([]);
      return;
    }
    form.reset({
      name: category.name,
      slug: category.slug,
      description: category.description ?? "",
      image: category.image,
      icon: category.icon,
      parentId: category.parentId ?? NONE,
    });
    setAttributeSchema(category.attributeSchema);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, category]);

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    try {
      const parentId = values.parentId && values.parentId !== NONE ? values.parentId : undefined;
      if (isEdit && category) {
        const body: UpdateCategoryInput = {
          name: values.name,
          slug: values.slug || undefined,
          description: values.description || undefined,
          image: values.image,
          icon: values.icon,
          attributeSchema,
          parentId: parentId ?? null,
        };
        // UpdateCategoryDto requires `id` inside the body too, not just the URL.
        await api.patch(`/admin/categories/${category.id}`, { ...body, id: category.id });
        toast.success("Category updated");
      } else {
        const body: CreateCategoryInput = {
          name: values.name,
          slug: values.slug || undefined,
          description: values.description || undefined,
          image: values.image,
          icon: values.icon,
          attributeSchema,
          parentId,
        };
        await api.post("/admin/categories", body);
        toast.success("Category created");
      }
      onOpenChange(false);
      onSaved();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to save category");
    } finally {
      setSubmitting(false);
    }
  }

  const parentOptions = categories.filter((c) => c.id !== category?.id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit category" : "Create category"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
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
                name="icon"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Icon <span aria-hidden="true" className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <Input placeholder="lucide icon name" {...field} />
                    </FormControl>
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
                    <ImageUploadInput value={field.value} onChange={field.onChange} scope="category" />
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
              name="parentId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Parent category</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="None (top-level)" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={NONE}>None (top-level)</SelectItem>
                      {parentOptions.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div>
              <FormLabel>Product detail fields</FormLabel>
              <p className="mb-2 text-sm text-muted-foreground">
                Define the fields available when adding products in this category. Their labels and values appear in the storefront product details.
              </p>
              <AttributeSchemaEditor fields={attributeSchema} onChange={setAttributeSchema} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="animate-spin" />}
                {isEdit ? "Save changes" : "Create category"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
