"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import type { B2bEnquiry, B2bEnquiryStatus } from "@/types/content";

const STATUS_OPTIONS: B2bEnquiryStatus[] = ["new", "contacted", "closed"];

const STATUS_BADGE_VARIANT: Record<
  B2bEnquiryStatus,
  "default" | "secondary" | "outline"
> = {
  new: "default",
  contacted: "secondary",
  closed: "outline",
};

export default function B2bEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<B2bEnquiry[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<B2bEnquiry | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get<PaginatedResult<B2bEnquiry>>("/admin/b2b-enquiries", { page, pageSize })
      .then((data) => {
        if (!cancelled) {
          setEnquiries(data.items);
          setTotal(data.total);
          setHasMore(data.hasMore);
        }
      })
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Failed to load enquiries";
        if (!cancelled) setError(message);
        toast.error(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, pageSize]);

  const updateStatus = async (enquiry: B2bEnquiry, status: B2bEnquiryStatus) => {
    if (status === enquiry.status) return;
    setUpdatingId(enquiry.id);
    try {
      await api.patch(`/admin/b2b-enquiries/${enquiry.id}/status`, { id: enquiry.id, status });
      setEnquiries((prev) =>
        prev.map((e) => (e.id === enquiry.id ? { ...e, status } : e)),
      );
      toast.success(`Marked ${enquiry.companyName} as ${status}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">B2B Enquiries</h1>
        <Badge variant="secondary">{total} total</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Enquiries</CardTitle>
        </CardHeader>
        <CardContent>
          {loading && <Skeleton className="h-64 w-full" />}

          {!loading && error && <p className="text-sm text-destructive">{error}</p>}

          {!loading && !error && enquiries.length === 0 && (
            <p className="text-sm text-muted-foreground">No B2B enquiries yet.</p>
          )}

          {!loading && !error && enquiries.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Email / Phone</TableHead>
                  <TableHead>MOQ</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {enquiries.map((enquiry) => (
                  <TableRow key={enquiry.id}>
                    <TableCell className="font-medium">{enquiry.companyName}</TableCell>
                    <TableCell>{enquiry.contactName}</TableCell>
                    <TableCell>
                      <div className="flex flex-col text-sm">
                        <span>{enquiry.email}</span>
                        {enquiry.phone && (
                          <span className="text-muted-foreground">{enquiry.phone}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{enquiry.moq.toLocaleString("en-IN")}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_BADGE_VARIANT[enquiry.status]}>
                        {enquiry.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => setViewing(enquiry)}>
                          View
                        </Button>
                        <Select
                          value={enquiry.status}
                          disabled={updatingId === enquiry.id}
                          onValueChange={(value) =>
                            updateStatus(enquiry, value as B2bEnquiryStatus)
                          }
                        >
                          <SelectTrigger size="sm" className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {STATUS_OPTIONS.map((status) => (
                              <SelectItem key={status} value={status}>
                                {status}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {!loading && !error && total > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
              <p className="text-sm text-muted-foreground">
                Page {page} of {Math.max(1, Math.ceil(total / pageSize))} · {total} enquiries
              </p>
              <div className="flex items-center gap-2">
                <Select
                  value={String(pageSize)}
                  onValueChange={(v) => {
                    setPageSize(Number(v));
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-8 w-[110px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10 / page</SelectItem>
                    <SelectItem value="20">20 / page</SelectItem>
                    <SelectItem value="50">50 / page</SelectItem>
                  </SelectContent>
                </Select>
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
                  disabled={!hasMore}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{viewing?.companyName}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="flex flex-col gap-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs text-muted-foreground">Contact</div>
                  <div>{viewing.contactName}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">MOQ</div>
                  <div>{viewing.moq.toLocaleString("en-IN")}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Email</div>
                  <div>{viewing.email}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Phone</div>
                  <div>{viewing.phone ?? "—"}</div>
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Message</div>
                <p className="mt-1 whitespace-pre-wrap">{viewing.message}</p>
              </div>
              {viewing.artworkUrl && (
                <div>
                  <div className="text-xs text-muted-foreground">Artwork</div>
                  <a
                    href={viewing.artworkUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline"
                  >
                    {viewing.artworkUrl}
                  </a>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
