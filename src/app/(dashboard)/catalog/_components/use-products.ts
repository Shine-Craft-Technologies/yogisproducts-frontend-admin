"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { api, ApiError, type PaginatedResult } from "@/lib/api-client";
import type { ProductSummary } from "@/types/catalog";

/**
 * Fetches a large page of product summaries (backend max pageSize is 100) for
 * use in picker components (kits/scenes/curations). GET /admin/products has
 * no text-search param, so pickers filter this client-side too.
 */
export function useProducts() {
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api
      .get<PaginatedResult<ProductSummary>>("/admin/products", { pageSize: 100 })
      .then((data) => {
        if (!cancelled) setProducts(data.items);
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
