"use client";

import { useEffect, useMemo, useState } from "react";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import type { Review } from "@/types/content";

import { StarRating } from "../_components/star-rating";
import { useProducts } from "../../catalog/_components/use-products";

const EXCERPT_LENGTH = 140;

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [actingId, setActingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [rejectTarget, setRejectTarget] = useState<Review | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);
  const { products } = useProducts();
  const productById = useMemo(() => {
    const map = new Map<string, { title: string; sku: string }>();
    for (const p of products) map.set(p.id, { title: p.title, sku: p.sku });
    return map;
  }, [products]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get<PaginatedResult<Review> | Review[]>("/admin/reviews", {
        page,
        pageSize,
        ...(statusFilter !== "all" ? { status: statusFilter } : {}),
      })
      .then((data) => {
        if (!cancelled) {
          if (Array.isArray(data)) {
            setReviews(data);
            setTotal(data.length);
            setHasMore(false);
          } else {
            setReviews(data.items);
            setTotal(data.total);
            setHasMore(data.hasMore);
          }
        }
      })
      .catch((err: unknown) => {
        const message = err instanceof ApiError ? err.message : "Failed to load reviews";
        if (!cancelled) setError(message);
        toast.error(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, pageSize, statusFilter]);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const moderate = async (review: Review, status: "approved" | "rejected") => {
    setActingId(review.id);
    try {
      await api.patch(`/admin/reviews/${review.id}/moderate`, { id: review.id, status });
      setReviews((prev) =>
        statusFilter === "all"
          ? prev.map((r) => (r.id === review.id ? { ...r, status } : r))
          : prev.filter((r) => r.id !== review.id),
      );
      toast.success(status === "approved" ? "Review approved" : "Review rejected");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update review");
    } finally {
      setActingId(null);
      setRejectTarget(null);
    }
  };

  const deleteReview = async (review: Review) => {
    setActingId(review.id);
    try {
      await api.delete(`/admin/reviews/${review.id}`);
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
      setTotal((t) => Math.max(0, t - 1));
      toast.success("Review deleted");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete review");
    } finally {
      setActingId(null);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Reviews</h1>
        <div className="flex items-center gap-3">
          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v as "pending" | "approved" | "rejected" | "all");
              setPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="all">All</SelectItem>
            </SelectContent>
          </Select>
          <Badge variant="secondary">{total} {statusFilter === "all" ? "total" : statusFilter}</Badge>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base capitalize">
            {statusFilter === "all" ? "All reviews" : `${statusFilter} reviews`}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading && <Skeleton className="h-64 w-full" />}

          {!loading && error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          {!loading && !error && reviews.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No {statusFilter === "all" ? "" : `${statusFilter} `}reviews.
            </p>
          )}

          {!loading && !error && reviews.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Author</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Review</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reviews.map((review) => {
                  const isExpanded = expanded.has(review.id);
                  const isLong = review.body.length > EXCERPT_LENGTH;
                  const displayBody =
                    isExpanded || !isLong
                      ? review.body
                      : `${review.body.slice(0, EXCERPT_LENGTH)}…`;

                  return (
                    <TableRow key={review.id}>
                      <TableCell className="max-w-[200px]">
                        <div className="truncate font-medium text-sm">
                          {productById.get(review.productId)?.title ?? review.productId}
                        </div>
                        <div className="truncate font-mono text-xs text-muted-foreground">
                          {productById.get(review.productId)?.sku ?? review.productId}
                        </div>
                      </TableCell>
                      <TableCell>{review.author}</TableCell>
                      <TableCell>
                        <StarRating rating={review.rating} />
                      </TableCell>
                      <TableCell className="max-w-md">
                        {review.title && (
                          <div className="mb-0.5 text-sm font-medium">{review.title}</div>
                        )}
                        <p className="text-sm text-muted-foreground">{displayBody}</p>
                        {isLong && (
                          <button
                            type="button"
                            onClick={() => toggleExpand(review.id)}
                            className="mt-1 text-xs font-medium text-primary hover:underline"
                          >
                            {isExpanded ? "Show less" : "Show more"}
                          </button>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {review.status !== "approved" && (
                            <Button
                              size="sm"
                              disabled={actingId === review.id}
                              onClick={() => moderate(review, "approved")}
                            >
                              Approve
                            </Button>
                          )}
                          {review.status !== "rejected" && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={actingId === review.id}
                              onClick={() => setRejectTarget(review)}
                            >
                              Reject
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={actingId === review.id}
                            onClick={() => setDeleteTarget(review)}
                          >
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}

          {!loading && !error && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
              <p className="text-sm text-muted-foreground">
                Page {page} of {Math.max(1, Math.ceil(total / pageSize))} · {total} {statusFilter === "all" ? "total" : statusFilter}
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

      <AlertDialog
        open={rejectTarget !== null}
        onOpenChange={(open) => !open && setRejectTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject this review?</AlertDialogTitle>
            <AlertDialogDescription>
              {rejectTarget && (
                <>
                  This will reject the review by <strong>{rejectTarget.author}</strong> for
                  product <strong>{rejectTarget.productId}</strong>. This action can be
                  reversed later by re-moderating the review.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => rejectTarget && moderate(rejectTarget, "rejected")}
            >
              Reject
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this review?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget && (
                <>
                  This will permanently delete the review by <strong>{deleteTarget.author}</strong>.
                  This action cannot be undone.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteTarget && deleteReview(deleteTarget)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
