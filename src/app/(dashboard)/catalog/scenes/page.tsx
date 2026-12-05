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
import type { Scene } from "@/types/catalog";
import { DeleteConfirmDialog } from "../_components/delete-confirm-dialog";
import { useProducts } from "../_components/use-products";
import { SceneFormDialog } from "./_components/scene-form-dialog";

export default function ScenesPage() {
  const { products } = useProducts();
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingScene, setEditingScene] = useState<Scene | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Scene | null>(null);
  const [deleting, setDeleting] = useState(false);

  function load() {
    api
      .get<Scene[]>("/admin/scenes")
      .then(setScenes)
      .catch((err: unknown) => {
        toast.error(err instanceof ApiError ? err.message : "Failed to load scenes");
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
      await api.delete(`/admin/scenes/${deleteTarget.id}`);
      toast.success("Scene deleted");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete scene");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Scenes</h1>
        <Button
          onClick={() => {
            setEditingScene(null);
            setFormOpen(true);
          }}
        >
          <Plus data-icon="inline-start" />
          New scene
        </Button>
      </div>

      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading &&
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={4}>
                    <Skeleton className="h-6 w-full" />
                  </TableCell>
                </TableRow>
              ))}
            {!loading && scenes.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                  No scenes yet.
                </TableCell>
              </TableRow>
            )}
            {!loading &&
              scenes.map((scene) => (
                <TableRow key={scene.id}>
                  <TableCell className="font-medium">{scene.title}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {scene.slug}
                  </TableCell>
                  <TableCell>
                    <Badge variant={scene.isActive ? "secondary" : "outline"}>
                      {scene.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingScene(scene);
                          setFormOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeleteTarget(scene)}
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

      <SceneFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        scene={editingScene}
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
