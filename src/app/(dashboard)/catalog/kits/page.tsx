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
import type { KitSummary } from "@/types/catalog";
import { DeleteConfirmDialog } from "../_components/delete-confirm-dialog";
import { useProducts } from "../_components/use-products";
import { KitFormDialog } from "./_components/kit-form-dialog";

function formatInr(rupees: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(rupees);
}

export default function KitsPage() {
  const { products } = useProducts();
  const [kits, setKits] = useState<KitSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingKit, setEditingKit] = useState<KitSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<KitSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  function load() {
    api
      .get<KitSummary[]>("/admin/kits")
      .then(setKits)
      .catch((err: unknown) => {
        toast.error(err instanceof ApiError ? err.message : "Failed to load kits");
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
      await api.delete(`/admin/kits/${deleteTarget.id}`);
      toast.success("Kit deleted");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete kit");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Kits</h1>
        <Button
          onClick={() => {
            setEditingKit(null);
            setFormOpen(true);
          }}
        >
          <Plus data-icon="inline-start" />
          New kit
        </Button>
      </div>

      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Badge</TableHead>
              <TableHead>Items total</TableHead>
              <TableHead>Bundle price</TableHead>
              <TableHead>Savings</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading &&
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={7}>
                    <Skeleton className="h-6 w-full" />
                  </TableCell>
                </TableRow>
              ))}
            {!loading && kits.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                  No kits yet.
                </TableCell>
              </TableRow>
            )}
            {!loading &&
              kits.map((kit) => (
                <TableRow key={kit.id}>
                  <TableCell className="font-medium">{kit.title}</TableCell>
                  <TableCell>
                    {kit.badge ? (
                      <Badge variant="outline">{kit.badge}</Badge>
                    ) : kit.savings > 0 ? (
                      <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                        Save {formatInr(kit.savings)}
                      </Badge>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>{formatInr(kit.itemsTotal)}</TableCell>
                  <TableCell className="font-semibold text-foreground">{formatInr(kit.bundlePrice)}</TableCell>
                  <TableCell>
                    {kit.savings > 0 ? (
                      <span className="font-medium text-emerald-600 dark:text-emerald-400">
                        Save {formatInr(kit.savings)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={kit.isActive ? "secondary" : "outline"}>
                      {kit.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingKit(kit);
                          setFormOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button variant="destructive" size="sm" onClick={() => setDeleteTarget(kit)}>
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>

      <KitFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        kit={editingKit}
        products={products}
        onSaved={load}
      />

      <DeleteConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete "${deleteTarget?.title}"?`}
        deleting={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
