"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, api } from "@/lib/api-client";
import type { CommerceConfig } from "@/types/pricing";

const configSchema = z.object({
  freeShippingThreshold: z.number().min(0, "Must be 0 or more"),
  paidShippingFee: z.number().min(0, "Must be 0 or more"),
  shippingFeePerKg: z.number().min(0, "Must be 0 or more"),
  platformFee: z.number().min(0, "Must be 0 or more"),
  expressFee: z.number().min(0).optional(),
});

type ConfigFormValues = z.infer<typeof configSchema>;

function toFormValues(config: CommerceConfig): ConfigFormValues {
  return {
    freeShippingThreshold: config.freeShippingThreshold,
    paidShippingFee: config.paidShippingFee,
    shippingFeePerKg: config.shippingFeePerKg ?? 50,
    platformFee: config.platformFee,
    expressFee: config.expressFee ?? undefined,
  };
}

export default function CommerceConfigPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<ConfigFormValues>({
    resolver: zodResolver(configSchema),
    defaultValues: {
      freeShippingThreshold: 0,
      paidShippingFee: 0,
      shippingFeePerKg: 50,
      platformFee: 0,
      expressFee: undefined,
    },
  });

  useEffect(() => {
    let cancelled = false;
    api
      .get<CommerceConfig>("/admin/commerce-config")
      .then((data) => {
        if (!cancelled) {
          form.reset(toFormValues(data));
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = err instanceof ApiError ? err.message : "Failed to load commerce config";
        setError(message);
        toast.error(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSubmit(values: ConfigFormValues) {
    setSubmitting(true);
    try {
      const updated = await api.patch<CommerceConfig>("/admin/commerce-config", values);
      form.reset(toFormValues(updated));
      toast.success("Commerce config updated");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update commerce config");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Commerce config</h1>

      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle className="text-base">Shipping & fees</CardTitle>
        </CardHeader>
        <CardContent>
          {loading && (
            <div className="flex flex-col gap-4">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          )}

          {!loading && error && (
            <p className="py-4 text-center text-sm text-muted-foreground">{error}</p>
          )}

          {!loading && !error && (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
                <FormField
                  control={form.control}
                  name="freeShippingThreshold"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Free shipping threshold</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          step="any"
                          value={field.value}
                          onChange={(e) => field.onChange(e.target.valueAsNumber)}
                        />
                      </FormControl>
                      <FormDescription>
                        Orders at or above this subtotal ship free.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="paidShippingFee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Paid shipping fee (flat fallback)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          step="any"
                          value={field.value}
                          onChange={(e) => field.onChange(e.target.valueAsNumber)}
                        />
                      </FormControl>
                      <FormDescription>
                        Used only when products in the cart have no weight set and order is below the free shipping threshold.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="shippingFeePerKg"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Shipping fee per KG (₹)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          step="any"
                          value={field.value}
                          onChange={(e) => field.onChange(e.target.valueAsNumber)}
                        />
                      </FormControl>
                      <FormDescription>
                        Rate charged per kilogram (rounded up to the next KG) when products have weight set.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="platformFee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Platform fee</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          step="any"
                          value={field.value}
                          onChange={(e) => field.onChange(e.target.valueAsNumber)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="expressFee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Express fee (optional)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          step="any"
                          value={field.value ?? ""}
                          onChange={(e) =>
                            field.onChange(e.target.value === "" ? undefined : e.target.valueAsNumber)
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" disabled={submitting} className="self-start">
                  {submitting && <Loader2 className="animate-spin" />}
                  Save changes
                </Button>
              </form>
            </Form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
