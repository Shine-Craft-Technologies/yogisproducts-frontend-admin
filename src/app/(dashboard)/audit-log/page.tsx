"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApiError, api, type PaginatedResult } from "@/lib/api-client";
import type { AuditLogEntry } from "@/types/audit";
import { AuditEntryDialog } from "./audit-entry-dialog";
import { BillsAuditTab } from "./bills-audit-tab";

const PAGE_SIZE = 20;

type PeriodPreset = "week" | "month" | "quarter" | "year";

/** Computes an ISO date range for a quick period-preset filter — week/month/quarter/year-wise views (feature #17). */
function presetRange(preset: PeriodPreset): { from: string; to: string } {
  const now = new Date();
  const to = now.toISOString().slice(0, 10);
  const from = new Date(now);
  if (preset === "week") from.setDate(now.getDate() - 7);
  if (preset === "month") from.setMonth(now.getMonth() - 1);
  if (preset === "quarter") from.setMonth(now.getMonth() - 3);
  if (preset === "year") from.setFullYear(now.getFullYear() - 1);
  return { from: from.toISOString().slice(0, 10), to };
}

export default function AuditLogPage() {
  const [result, setResult] = useState<PaginatedResult<AuditLogEntry> | null>(null);
  const [isLoading, startTransition] = useTransition();
  const [page, setPage] = useState(1);

  const [actorUserIdInput, setActorUserIdInput] = useState("");
  const [entityTypeInput, setEntityTypeInput] = useState("");
  const [actorUserId, setActorUserId] = useState("");
  const [entityType, setEntityType] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [selected, setSelected] = useState<AuditLogEntry | null>(null);

  // Reset to page 1 whenever filters change, computed during render
  // (React's recommended alternative to a dedicated reset effect).
  const [applied, setApplied] = useState({ actorUserId, entityType, dateFrom, dateTo });
  if (
    applied.actorUserId !== actorUserId ||
    applied.entityType !== entityType ||
    applied.dateFrom !== dateFrom ||
    applied.dateTo !== dateTo
  ) {
    setApplied({ actorUserId, entityType, dateFrom, dateTo });
    setPage(1);
  }

  // Debounce the free-text filters before they drive a fetch.
  useEffect(() => {
    const t = setTimeout(() => setActorUserId(actorUserIdInput.trim()), 350);
    return () => clearTimeout(t);
  }, [actorUserIdInput]);

  useEffect(() => {
    const t = setTimeout(() => setEntityType(entityTypeInput.trim()), 350);
    return () => clearTimeout(t);
  }, [entityTypeInput]);

  useEffect(() => {
    const controller = new AbortController();
    startTransition(async () => {
      try {
        const data = await api.get<PaginatedResult<AuditLogEntry>>("/admin/audit-log", {
          page,
          pageSize: PAGE_SIZE,
          actorUserId: actorUserId || undefined,
          entityType: entityType || undefined,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
        });
        if (!controller.signal.aborted) setResult(data);
      } catch (err) {
        if (!controller.signal.aborted) {
          toast.error(err instanceof ApiError ? err.message : "Failed to load audit log");
        }
      }
    });
    return () => controller.abort();
  }, [page, actorUserId, entityType, dateFrom, dateTo]);

  const entries = result?.items ?? [];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Audit &amp; Sales Bills</h1>

      <Tabs defaultValue="bills" className="w-full">
        <TabsList>
          <TabsTrigger value="bills">Sales &amp; Bills Reports</TabsTrigger>
          <TabsTrigger value="activity">Admin Activity Log</TabsTrigger>
        </TabsList>

        <TabsContent value="bills" className="pt-4">
          <BillsAuditTab />
        </TabsContent>

        <TabsContent value="activity" className="flex flex-col gap-6 pt-4">

      <div className="flex flex-wrap gap-2">
        {(["week", "month", "quarter", "year"] as const).map((preset) => (
          <Button
            key={preset}
            variant="outline"
            size="sm"
            onClick={() => {
              const { from, to } = presetRange(preset);
              setDateFrom(from);
              setDateTo(to);
            }}
          >
            Past {preset}
          </Button>
        ))}
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setDateFrom("");
            setDateTo("");
          }}
        >
          All time
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="actorUserId">Customer / staff (actor) ID</Label>
          <Input
            id="actorUserId"
            placeholder="uuid…"
            value={actorUserIdInput}
            onChange={(e) => setActorUserIdInput(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="entityType">Entity type</Label>
          <Input
            id="entityType"
            placeholder="e.g. order, product, user"
            value={entityTypeInput}
            onChange={(e) => setEntityTypeInput(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="dateFrom">From</Label>
          <Input
            id="dateFrom"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="dateTo">To</Label>
          <Input
            id="dateTo"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>
      </div>

      <Card>
        <CardContent>
          {isLoading && !result && <Skeleton className="h-64 w-full" />}

          {!isLoading && result && entries.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No audit entries match these filters.
            </p>
          )}

          {result && entries.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Actor</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Timestamp</TableHead>
                  <TableHead className="text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-medium">
                      {entry.actorEmail ?? entry.actorUserId ?? "system"}
                    </TableCell>
                    <TableCell>{entry.action}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {entry.entityType} · {entry.entityId}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(entry.createdAt), "PPp")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => setSelected(entry)}>
                        View diff
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {result && result.total > PAGE_SIZE && (
            <div className="flex items-center justify-between pt-4">
              <p className="text-sm text-muted-foreground">
                Page {result.page} of {Math.max(1, Math.ceil(result.total / result.pageSize))} ·{" "}
                {result.total} entries
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!result.hasMore}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <AuditEntryDialog
        entry={selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
        </TabsContent>
      </Tabs>
    </div>
  );
}
