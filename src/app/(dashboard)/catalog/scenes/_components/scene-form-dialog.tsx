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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, api } from "@/lib/api-client";
import type {
  CreateSceneInput,
  ProductSummary,
  Scene,
  SceneDetail,
  UpdateSceneInput,
} from "@/types/catalog";
import { HotspotEditor, type HotspotRow } from "./hotspot-editor";
import { ImageUploadInput } from "../../_components/image-upload-input";

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z.string().optional(),
  description: z.string().optional(),
  image: z.string().min(1, "Image URL is required"),
  bundlePriceOverride: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function SceneFormDialog({
  open,
  onOpenChange,
  scene,
  products,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scene: Scene | null;
  products: ProductSummary[];
  onSaved: () => void;
}) {
  const isEdit = !!scene;
  const [submitting, setSubmitting] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [hotspots, setHotspots] = useState<HotspotRow[]>([]);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { title: "", slug: "", description: "", image: "", bundlePriceOverride: "" },
  });

  useEffect(() => {
    if (!open) return;
    if (!scene) {
      form.reset({ title: "", slug: "", description: "", image: "", bundlePriceOverride: "" });
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resetting form-local state to match the dialog's target on open/switch, not a derived render value
      setHotspots([]);
      return;
    }
    setLoadingDetail(true);
    api
      .get<SceneDetail>(`/scenes/${scene.slug}`)
      .then((data) => {
        form.reset({
          title: data.title,
          slug: data.slug,
          description: data.description ?? "",
          image: data.image,
          bundlePriceOverride:
            data.bundlePriceOverride != null ? String(data.bundlePriceOverride) : "",
        });
        setHotspots(
          data.hotspots.map((h) => ({
            productId: h.product.id,
            xPct: String(h.xPct),
            yPct: String(h.yPct),
          })),
        );
      })
      .catch((err: unknown) => {
        toast.error(err instanceof ApiError ? err.message : "Failed to load scene detail");
      })
      .finally(() => setLoadingDetail(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, scene]);

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    try {
      const validHotspots = hotspots.filter((h) => h.productId);
      if (validHotspots.length === 0) {
        toast.error("Add at least one hotspot");
        setSubmitting(false);
        return;
      }
      const hotspotInputs = validHotspots.map((h) => ({
        productId: h.productId,
        xPct: Number(h.xPct),
        yPct: Number(h.yPct),
      }));
      const bundlePriceOverride = values.bundlePriceOverride
        ? Number(values.bundlePriceOverride)
        : undefined;

      if (isEdit && scene) {
        const body: UpdateSceneInput = {
          title: values.title,
          slug: values.slug || undefined,
          description: values.description || undefined,
          image: values.image,
          bundlePriceOverride: bundlePriceOverride ?? null,
          hotspots: hotspotInputs,
        };
        // UpdateSceneDto requires `id` inside the body too, not just the URL.
        await api.patch(`/admin/scenes/${scene.id}`, { ...body, id: scene.id });
        toast.success("Scene updated");
      } else {
        const body: CreateSceneInput = {
          title: values.title,
          slug: values.slug || undefined,
          description: values.description || undefined,
          image: values.image,
          bundlePriceOverride,
          hotspots: hotspotInputs,
        };
        await api.post("/admin/scenes", body);
        toast.success("Scene created");
      }
      onOpenChange(false);
      onSaved();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to save scene");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit scene" : "Create scene"}</DialogTitle>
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
                  name="bundlePriceOverride"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bundle price override</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} />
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
                    <FormLabel>Scene image URL <span aria-hidden="true" className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <ImageUploadInput value={field.value} onChange={field.onChange} scope="scene" />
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
              <div>
                <FormLabel>Hotspots</FormLabel>
                <p className="mb-2 text-sm text-muted-foreground">
                  Click on the scene image to place each product&apos;s hotspot pin.
                </p>
                <HotspotEditor
                  rows={hotspots}
                  onChange={setHotspots}
                  products={products}
                  imageUrl={form.watch("image")}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting && <Loader2 className="animate-spin" />}
                  {isEdit ? "Save changes" : "Create scene"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
