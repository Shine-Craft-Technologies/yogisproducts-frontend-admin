"use client";

import { format } from "date-fns";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AuditLogEntry } from "@/types/audit";

function prettyJson(value: unknown) {
  if (value === null || value === undefined) return "—";
  return JSON.stringify(value, null, 2);
}

interface AuditEntryDialogProps {
  entry: AuditLogEntry | null;
  onOpenChange: (open: boolean) => void;
}

export function AuditEntryDialog({ entry, onOpenChange }: AuditEntryDialogProps) {
  return (
    <Dialog open={!!entry} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Audit entry</DialogTitle>
          {entry && (
            <DialogDescription>
              {entry.action} on {entry.entityType} · {entry.entityId} ·{" "}
              {format(new Date(entry.createdAt), "PPp")}
            </DialogDescription>
          )}
        </DialogHeader>

        {entry && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <h3 className="text-sm font-medium text-muted-foreground">Before</h3>
              <pre className="max-h-80 overflow-auto rounded-md bg-muted p-3 text-xs">
                {prettyJson(entry.beforeJson)}
              </pre>
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="text-sm font-medium text-muted-foreground">After</h3>
              <pre className="max-h-80 overflow-auto rounded-md bg-muted p-3 text-xs">
                {prettyJson(entry.afterJson)}
              </pre>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
