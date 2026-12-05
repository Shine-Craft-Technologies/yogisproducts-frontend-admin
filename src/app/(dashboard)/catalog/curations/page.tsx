"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, ApiError } from "@/lib/api-client";
import type { Curation } from "@/types/catalog";
import { DeleteConfirmDialog } from "../_components/delete-confirm-dialog";
import { useCategories } from "../_components/use-categories";
import { useProducts } from "../_components/use-products";
import { CurationFormDialog } from "./_components/curation-form-dialog";

export default function CurationsPage() {
  const { categories } = useCategories();
  const { products } = useProducts();
  const [curations, setCurations] = useState<Curation[]>([]);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCuration, setEditingCuration] = useState<Curation | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Curation | null>(null);
  const [deleting, setDeleting] = useState(false);

  function load() {
    api
      .get<Curation[]>("/admin/curations")
      .then(setCurations)
      .catch((err: unknown) => {
        toast.error(err instanceof ApiError ? err.message : "Failed to load shop groupings");
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/curations/${deleteTarget.id}`);
      toast.success("Shop grouping deleted");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete shop grouping");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Shop by Intention &amp; Collection</h1>
        <Button
          onClick={() => {
            setEditingCuration(null);
            setFormOpen(true);
          }}
        >
          <Plus data-icon="inline-start" />
          New shop grouping
        </Button>
      </div>

      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Kind</TableHead>
              <TableHead>Categories</TableHead>
              <TableHead>Products</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading &&
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={6}>
                    <Skeleton className="h-6 w-full" />
                  </TableCell>
                </TableRow>
              ))}
            {!loading && curations.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  No shop groupings yet.
                </TableCell>
              </TableRow>
            )}
            {!loading &&
              curations.map((curation) => (
                <TableRow key={curation.id}>
                  <TableCell className="font-medium">{curation.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{curation.kind}</Badge>
                  </TableCell>
                  <TableCell>{curation.categoryIds.length}</TableCell>
                  <TableCell>{curation.productIds.length}</TableCell>
                  <TableCell>
                    <Badge variant={curation.isActive ? "secondary" : "outline"}>
                      {curation.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingCuration(curation);
                          setFormOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeleteTarget(curation)}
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

      <CurationFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        curation={editingCuration}
        categories={categories}
        products={products}
        onSaved={load}
      />

      <DeleteConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete "${deleteTarget?.name}"?`}
        deleting={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
