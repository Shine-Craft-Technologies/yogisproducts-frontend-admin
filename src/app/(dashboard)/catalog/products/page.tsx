"use client";

import { useEffect, useMemo, useState } from "react";
import { Box, Eye, Loader2, Plus, Search } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, ApiError, type PaginatedResult } from "@/lib/api-client";
import type { ProductSummary } from "@/types/catalog";
import { useCategories } from "../_components/use-categories";
import { ProductFormDialog } from "./_components/product-form-dialog";
import { Model3dDialog } from "@/components/common/model-3d-dialog";

const PAGE_SIZE = 20;

function formatInr(rupees: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(rupees);
}

export default function ProductsPage() {
  const { categories } = useCategories();
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [stockFilter, setStockFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [flagFilter, setFlagFilter] = useState<string>("all");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductSummary | null>(null);
  const [preview3dProduct, setPreview3dProduct] = useState<ProductSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  function load() {
    // GET /admin/products has no text-search param — fetch the backend's max
    // page size and do search/filter/pagination client-side over that set.
    api
      .get<PaginatedResult<ProductSummary>>("/admin/products", { pageSize: 100 })
      .then((data) => setProducts(data.items))
      .catch((err: unknown) => {
        toast.error(err instanceof ApiError ? err.message : "Failed to load products");
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const list = products.filter((p) => {
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (!p.title.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) {
          return false;
        }
      }
      if (categoryFilter !== "all" && !p.categoryIds.includes(categoryFilter)) return false;
      const isProductInStock = p.inStock && (p.stockQuantity === undefined || p.stockQuantity > 0);
      if (stockFilter === "in" && !isProductInStock) return false;
      if (stockFilter === "out" && isProductInStock) return false;
      if (statusFilter === "active" && p.isActive === false) return false;
      if (statusFilter === "inactive" && p.isActive !== false) return false;
      if (flagFilter === "featured" && !p.isFeatured) return false;
      if (flagFilter === "new" && !p.isNew) return false;
      if (flagFilter === "top-sellers" && !p.isTopSeller) return false;
      if (flagFilter === "3d" && !p.model3dUrl) return false;
      return true;
    });

    return list.sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
  }, [products, search, categoryFilter, stockFilter, statusFilter, flagFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page_ = Math.min(page, totalPages);
  const pageItems = filtered.slice((page_ - 1) * PAGE_SIZE, page_ * PAGE_SIZE);

  function updateSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function updateCategoryFilter(value: string) {
    setCategoryFilter(value);
    setPage(1);
  }

  function updateStockFilter(value: string) {
    setStockFilter(value);
    setPage(1);
  }

  function updateStatusFilter(value: string) {
    setStatusFilter(value);
    setPage(1);
  }

  function updateFlagFilter(value: string) {
    setFlagFilter(value);
    setPage(1);
  }

  function categoryName(id: string) {
    return categories.find((c) => c.id === id)?.name ?? id;
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/products/${deleteTarget.id}`);
      toast.success("Product deleted");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete product");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
        <Button
          onClick={() => {
            setEditingProduct(null);
            setFormOpen(true);
          }}
        >
          <Plus data-icon="inline-start" />
          New product
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-64">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search title or SKU…"
            value={search}
            onChange={(e) => updateSearch(e.target.value)}
            className="pl-8"
          />
        </div>
        <Select value={categoryFilter} onValueChange={updateCategoryFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={stockFilter} onValueChange={updateStockFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Stock" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All stock</SelectItem>
            <SelectItem value="in">In stock</SelectItem>
            <SelectItem value="out">Out of stock</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={updateStatusFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
        <Select value={flagFilter} onValueChange={updateFlagFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Flags" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All flags</SelectItem>
            <SelectItem value="featured">Featured only</SelectItem>
            <SelectItem value="new">New products</SelectItem>
            <SelectItem value="top-sellers">Top sellers</SelectItem>
            <SelectItem value="3d">Has 3D model</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Flags</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading &&
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={8}>
                    <Skeleton className="h-6 w-full" />
                  </TableCell>
                </TableRow>
              ))}
            {!loading && pageItems.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                  No products found.
                </TableCell>
              </TableRow>
            )}
            {!loading &&
              pageItems.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="max-w-64 truncate font-medium">{p.title}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {p.sku}
                  </TableCell>
                  <TableCell>{categoryName(p.categoryId)}</TableCell>
                  <TableCell>{formatInr(p.basePrice)}</TableCell>
                  <TableCell>
                    {p.stockQuantity !== undefined && p.stockQuantity > 0 && p.inStock ? (
                      <Badge
                        variant="secondary"
                        className={
                          p.stockQuantity <= 5
                            ? "border-amber-500/40 text-amber-600 dark:text-amber-400 bg-amber-500/10"
                            : "border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                        }
                      >
                        {p.stockQuantity <= 5 ? `Low: ${p.stockQuantity} left` : `${p.stockQuantity} in stock`}
                      </Badge>
                    ) : (
                      <Badge variant="destructive">Out of stock (0)</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {p.isActive !== false ? (
                      <Badge
                        variant="secondary"
                        className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                      >
                        Active
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="border-border text-muted-foreground bg-muted/40"
                      >
                        Inactive
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {p.model3dUrl && (
                        <Badge
                          variant="outline"
                          className="cursor-pointer gap-1 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400 border-emerald-500/30 transition-colors"
                          onClick={() => setPreview3dProduct(p)}
                          title="Click to preview 3D Model"
                        >
                          <Box className="size-3" />
                          3D
                        </Badge>
                      )}
                      {p.isNew && <Badge variant="outline">New</Badge>}
                      {p.isTopSeller && <Badge variant="outline">Top seller</Badge>}
                      {p.isFeatured && <Badge variant="outline">Featured</Badge>}
                      <span className="self-center text-xs text-muted-foreground">
                        Order {p.sortOrder}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {p.model3dUrl && (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="gap-1 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-500/30"
                          onClick={() => setPreview3dProduct(p)}
                        >
                          <Eye className="size-3.5" />
                          3D
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingProduct(p);
                          setFormOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeleteTarget(p)}
                      >
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>

      {!loading && filtered.length > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {filtered.length} product{filtered.length === 1 ? "" : "s"} · page {page_} of{" "}
            {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page_ <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page_ >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <ProductFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        product={editingProduct}
        categories={categories}
        onSaved={load}
      />

      {preview3dProduct && (
        <Model3dDialog
          open={!!preview3dProduct}
          onOpenChange={(open) => !open && setPreview3dProduct(null)}
          modelUrl={preview3dProduct.model3dUrl}
          title={preview3dProduct.title}
          sku={preview3dProduct.sku}
        />
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete &quot;{deleteTarget?.title}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>
              This can&apos;t be undone. The product will be removed from the catalog.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
            >
              {deleting && <Loader2 className="animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
