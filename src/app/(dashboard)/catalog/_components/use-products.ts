"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ApiError, fetchAllPages } from "@/lib/api-client";
import type { ProductSummary } from "@/types/catalog";

/**
 * Fetches all product summaries across backend pages for use in picker
 * components (kits/scenes/curations).
 */
export function useProducts() {
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchAllPages<ProductSummary>("/admin/products", 100)
      .then((items) => {
        if (!cancelled) setProducts(items);
      })
      .catch((err: unknown) => {
        toast.error(err instanceof ApiError ? err.message : "Failed to load products");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { products, loading };
}
