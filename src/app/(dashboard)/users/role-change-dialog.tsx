"use client";

import { useState } from "react";
import { toast } from "sonner";
import { TriangleAlert } from "lucide-react";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError, api } from "@/lib/api-client";
import { USER_ROLE_VALUES, type UserProfileDto, type UserRole } from "@/types/users";

interface RoleChangeDialogProps {
  user: UserProfileDto | null;
  currentUserId: string | null;
  onOpenChange: (open: boolean) => void;
  onChanged: () => void;
}

export function RoleChangeDialog({
  user,
  currentUserId,
  onOpenChange,
  onChanged,
}: RoleChangeDialogProps) {
  const [role, setRole] = useState<UserRole | null>(null);
  const [trackedUserId, setTrackedUserId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Sync `role` to the freshly-opened user, computed during render
  // (React's recommended alternative to a dedicated reset effect).
  if (user && trackedUserId !== user.id) {
    setTrackedUserId(user.id);
    setRole(user.role);
  }

  const isSelfDemotion =
    !!user && user.id === currentUserId && role !== null && role !== "admin" && user.role === "admin";

  async function handleConfirm() {
    if (!user || !role || isSelfDemotion) return;
    setSubmitting(true);
    try {
      await api.patch(`/admin/users/${user.id}/role`, { role });
      toast.success(`${user.email}'s role updated to ${role}`);
      onOpenChange(false);
      onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update role");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AlertDialog open={!!user} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Change role</AlertDialogTitle>
          <AlertDialogDescription>
            {user ? `Update the role for ${user.email}.` : null}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <Select value={role ?? undefined} onValueChange={(value) => setRole(value as UserRole)}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select role" />
          </SelectTrigger>
          <SelectContent>
            {USER_ROLE_VALUES.map((r) => (
              <SelectItem key={r} value={r}>
                {r}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {isSelfDemotion && (
          <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            <span>
              You can&apos;t remove your own admin role. Ask another admin to change it for you.
            </span>
          </div>
        )}

        <AlertDialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={submitting || !role || role === user?.role || isSelfDemotion}
          >
            {submitting ? "Saving…" : "Confirm"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
