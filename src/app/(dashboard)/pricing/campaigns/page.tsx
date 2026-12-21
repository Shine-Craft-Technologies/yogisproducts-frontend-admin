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
import type { DiscountCampaign } from "@/types/pricing";
import { CampaignFormDialog } from "./campaign-form-dialog";

function formatDiscount(campaign: DiscountCampaign) {
  return campaign.type === "PERCENT" ? `${campaign.value}%` : `₹${campaign.value}`;
}

function formatScope(campaign: DiscountCampaign) {
  switch (campaign.scopeKind) {
    case "ALL":
      return "All products";
    case "CATEGORY":
      return `${campaign.categoryIds.length} categor${campaign.categoryIds.length === 1 ? "y" : "ies"}`;
    case "PRODUCT":
      return `${campaign.productIds.length} product${campaign.productIds.length === 1 ? "" : "s"}`;
  }
}

function formatWindow(campaign: DiscountCampaign) {
  return `${format(new Date(campaign.startAt), "PP")} → ${format(new Date(campaign.endAt), "PP")}`;
}

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<DiscountCampaign[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<DiscountCampaign | null>(null);

  useEffect(() => {
    api
      .get<PaginatedResult<DiscountCampaign>>("/admin/campaigns", { page: 1, pageSize: 100 })
      .then((res) => {
        setCampaigns(res.items);
        setError(null);
      })
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Failed to load campaigns";
        setError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }, []);

  function reload() {
    setLoading(true);
    api
      .get<PaginatedResult<DiscountCampaign>>("/admin/campaigns", { page: 1, pageSize: 100 })
      .then((res) => {
        setCampaigns(res.items);
        setError(null);
      })
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Failed to load campaigns";
        setError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(campaign: DiscountCampaign) {
    setEditing(campaign);
    setDialogOpen(true);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Campaigns</h1>
        <Button onClick={openCreate}>
          <Plus />
          New campaign
        </Button>
      </div>

      <Card>
        <CardContent>
          {loading && <Skeleton className="h-64 w-full" />}

          {!loading && error && (
            <p className="py-8 text-center text-sm text-muted-foreground">{error}</p>
          )}

          {!loading && !error && campaigns?.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No campaigns yet. Create one to get started.
            </p>
          )}

          {!loading && !error && campaigns && campaigns.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Label</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead>Window</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {campaigns.map((campaign) => (
                  <TableRow key={campaign.id}>
                    <TableCell className="font-medium">{campaign.label}</TableCell>
                    <TableCell>{formatDiscount(campaign)}</TableCell>
                    <TableCell>{formatScope(campaign)}</TableCell>
                    <TableCell className="text-muted-foreground">{formatWindow(campaign)}</TableCell>
                    <TableCell>
                      {(() => {
                        const now = Date.now();
                        const isEnded = new Date(campaign.endAt).getTime() < now;
                        const isScheduled = new Date(campaign.startAt).getTime() > now;
                        if (!campaign.isActive) {
                          return <Badge variant="secondary">Inactive</Badge>;
                        }
                        if (isEnded) {
                          return <Badge variant="outline" className="border-muted-foreground/40 text-muted-foreground">Ended</Badge>;
                        }
                        if (isScheduled) {
                          return <Badge variant="outline" className="border-amber-500/40 text-amber-600 dark:text-amber-400">Scheduled</Badge>;
                        }
                        return <Badge variant="default">Active</Badge>;
                      })()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon-sm" onClick={() => openEdit(campaign)}>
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

      <CampaignFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        campaign={editing}
        onSaved={reload}
      />
    </div>
  );
}
