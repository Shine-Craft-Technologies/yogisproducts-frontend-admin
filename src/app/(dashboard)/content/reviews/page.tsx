"use client";

import { useEffect, useState } from "react";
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

const EXCERPT_LENGTH = 140;

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [actingId, setActingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Review | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get<PaginatedResult<Review> | Review[]>("/admin/reviews/pending")
      .then((data) => {
        if (!cancelled) setReviews(Array.isArray(data) ? data : data.items);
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
  }, []);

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
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
      toast.success(status === "approved" ? "Review approved" : "Review rejected");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update review");
    } finally {
      setActingId(null);
      setRejectTarget(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Reviews</h1>
        <Badge variant="secondary">{reviews.length} pending</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pending reviews</CardTitle>
        </CardHeader>
        <CardContent>
          {loading && <Skeleton className="h-64 w-full" />}

          {!loading && error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          {!loading && !error && reviews.length === 0 && (
            <p className="text-sm text-muted-foreground">No pending reviews.</p>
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
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {review.productId}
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
                          <Button
                            size="sm"
                            disabled={actingId === review.id}
                            onClick={() => moderate(review, "approved")}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={actingId === review.id}
                            onClick={() => setRejectTarget(review)}
                          >
                            Reject
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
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
    </div>
  );
}
