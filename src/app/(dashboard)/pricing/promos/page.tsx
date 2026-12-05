"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import { Pencil, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError, api, type PaginatedResult } from "@/lib/api-client";
import type { PromoCode } from "@/types/pricing";
import { PromoFormDialog } from "./promo-form-dialog";

function formatDiscount(promo: PromoCode) {
  return promo.type === "PERCENT" ? `${promo.value}%` : `₹${promo.value}`;
}

function formatWindow(promo: PromoCode) {
  if (!promo.startsAt && !promo.endsAt) return "No window";
  const starts = promo.startsAt ? format(new Date(promo.startsAt), "PP") : "—";
  const ends = promo.endsAt ? format(new Date(promo.endsAt), "PP") : "—";
  return `${starts} → ${ends}`;
}

export default function PromosPage() {
  const [promos, setPromos] = useState<PromoCode[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PromoCode | null>(null);

  useEffect(() => {
    api
      .get<PaginatedResult<PromoCode>>("/admin/promos", { page: 1, pageSize: 100 })
      .then((res) => {
        setPromos(res.items);
        setError(null);
      })
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Failed to load promo codes";
        setError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }, []);

  function reload() {
    setLoading(true);
    api
      .get<PaginatedResult<PromoCode>>("/admin/promos", { page: 1, pageSize: 100 })
      .then((res) => {
        setPromos(res.items);
        setError(null);
      })
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Failed to load promo codes";
        setError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(promo: PromoCode) {
    setEditing(promo);
    setDialogOpen(true);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Promo codes</h1>
        <Button onClick={openCreate}>
          <Plus />
          New promo code
        </Button>
      </div>

      <Card>
        <CardContent>
          {loading && <Skeleton className="h-64 w-full" />}

          {!loading && error && (
            <p className="py-8 text-center text-sm text-muted-foreground">{error}</p>
          )}

          {!loading && !error && promos?.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No promo codes yet. Create one to get started.
            </p>
          )}

          {!loading && !error && promos && promos.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Label</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Window</TableHead>
                  <TableHead>Usage</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {promos.map((promo) => (
                  <TableRow key={promo.id}>
                    <TableCell className="font-medium">{promo.code}</TableCell>
                    <TableCell>{promo.label}</TableCell>
                    <TableCell>{formatDiscount(promo)}</TableCell>
                    <TableCell className="text-muted-foreground">{formatWindow(promo)}</TableCell>
                    <TableCell>
                      <div>
                        {promo.usedCount}
                        {promo.usageLimit ? ` / ${promo.usageLimit}` : " / ∞"}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Per user: {promo.perUserLimit ?? "∞"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1.5">
                        <Badge variant={promo.isActive ? "default" : "secondary"}>
                          {promo.isActive ? "Active" : "Inactive"}
                        </Badge>
                        {promo.isReferralBase && <Badge variant="outline">Referral</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon-sm" onClick={() => openEdit(promo)}>
                        <Pencil />
                        <span className="sr-only">Edit</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <PromoFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        promo={editing}
        onSaved={reload}
      />
    </div>
  );
}
