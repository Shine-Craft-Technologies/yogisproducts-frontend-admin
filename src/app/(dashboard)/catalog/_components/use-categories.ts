"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { api, ApiError } from "@/lib/api-client";
import type { Category } from "@/types/catalog";

/** Fetches the full category list once (admin-bff's findAll has no pagination). */
export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let lastRequestAt = 0;
    let requestInFlight = false;

    function loadCategories() {
      const now = Date.now();
      if (requestInFlight || now - lastRequestAt < 1000) return;
      lastRequestAt = now;
      requestInFlight = true;

      api
        .get<Category[]>("/admin/categories")
        .then((data) => {
          if (!cancelled) setCategories(data);
        })
        .catch((err: unknown) => {
          if (!cancelled) {
            toast.error(err instanceof ApiError ? err.message : "Failed to load categories");
          }
        })
        .finally(() => {
          requestInFlight = false;
          if (!cancelled) setLoading(false);
        });
    }

    function refreshWhenVisible() {
      if (document.visibilityState === "visible") loadCategories();
    }

    loadCategories();
    window.addEventListener("focus", loadCategories);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", loadCategories);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, []);

  return { categories, loading };
}
