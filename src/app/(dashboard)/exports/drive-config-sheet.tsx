"use client";

import { useEffect, useState } from "react";
import { Loader2, CheckCircle2, AlertCircle, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { api, ApiError } from "@/lib/api-client";
import type {
  GoogleDriveBackupsResponse,
  GoogleDriveTestResult,
} from "@/types/exports";

interface DriveConfigSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  driveState: GoogleDriveBackupsResponse | null;
  onSaved: () => Promise<void> | void;
}

export function DriveConfigSheet({
  open,
  onOpenChange,
  driveState,
  onSaved,
}: DriveConfigSheetProps) {
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [refreshToken, setRefreshToken] = useState("");
  const [folderId, setFolderId] = useState("");
  const [retentionCount, setRetentionCount] = useState("5");
  const [schedule, setSchedule] = useState("0 3 * * 0");

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<GoogleDriveTestResult | null>(
    null,
  );

  useEffect(() => {
    if (!open) return;
    setClientId(driveState?.clientId ?? "");
    setClientSecret("");
    setRefreshToken("");
    setFolderId(driveState?.folderId ?? "");
    setRetentionCount(String(driveState?.retentionCount ?? 5));
    setSchedule(driveState?.schedule ?? "0 3 * * 0");
    setTestResult(null);
  }, [open, driveState]);

  async function handleSave() {
    if (!folderId.trim()) {
      toast.error("Google Drive Folder ID is required");
      return;
    }

    const parsedRetention = Number.parseInt(retentionCount, 10);
    if (!Number.isFinite(parsedRetention) || parsedRetention < 1 || parsedRetention > 52) {
      toast.error("Retention count must be between 1 and 52 backups");
      return;
    }

    setSaving(true);
    setTestResult(null);
    try {
      await api.patch("/admin/credentials/google-drive", {
        clientId: clientId.trim() || undefined,
        clientSecret: clientSecret.trim() || undefined,
        refreshToken: refreshToken.trim() || undefined,
        folderId: folderId.trim(),
        retentionCount: parsedRetention,
        schedule: schedule.trim() || "0 3 * * 0",
      });
      toast.success("Google Drive settings encrypted and saved");
      setClientSecret("");
      setRefreshToken("");
      await onSaved();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Failed to save Google Drive settings",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await api.post<GoogleDriveTestResult>(
        "/admin/backups/google-drive/test",
        {},
      );
      setTestResult(result);
      if (result.ok) {
        toast.success("Google Drive connection verified");
      } else {
        toast.error(result.error ?? "Google Drive connection failed");
      }
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Failed to test connection";
      setTestResult({
        ok: false,
        source: driveState?.source ?? "env",
        folderId: driveState?.folderId ?? null,
        retentionCount: driveState?.retentionCount ?? 5,
        error: message,
      });
      toast.error(message);
    } finally {
      setTesting(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg flex flex-col gap-0 p-0">
        <SheetHeader className="border-b border-border px-6 py-5">
          <div className="flex items-center gap-2">
            <SheetTitle className="text-lg">Google Drive Backup Settings</SheetTitle>
            {driveState?.source === "database" && (
              <Badge variant="outline" className="text-[11px] font-medium">
                DB Encrypted
              </Badge>
            )}
          </div>
          <SheetDescription>
            Stored with AES-256-GCM encryption in the database. Leave secret fields
            blank to keep the existing saved values.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
            <span>
              Secrets are never returned to the browser. You can update them here
              anytime without editing server files or restarting containers.
            </span>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="gdrive-client-id">OAuth Client ID</Label>
            <Input
              id="gdrive-client-id"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              placeholder="123456789-xxxx.apps.googleusercontent.com"
              className="font-mono text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="gdrive-client-secret">OAuth Client Secret</Label>
              {driveState?.hasClientSecret && (
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                  Saved — leave blank to keep
                </span>
              )}
            </div>
            <Input
              id="gdrive-client-secret"
              type="password"
              value={clientSecret}
              onChange={(e) => setClientSecret(e.target.value)}
              placeholder={
                driveState?.hasClientSecret
                  ? "••••••••••••••••"
                  : "GOCSPX-..."
              }
              className="font-mono text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="gdrive-refresh-token">OAuth Refresh Token</Label>
              {driveState?.hasRefreshToken && (
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                  Saved — leave blank to keep
                </span>
              )}
            </div>
            <Input
              id="gdrive-refresh-token"
              type="password"
              value={refreshToken}
              onChange={(e) => setRefreshToken(e.target.value)}
              placeholder={
                driveState?.hasRefreshToken ? "••••••••••••••••" : "1//..."
              }
              className="font-mono text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="gdrive-folder-id">Target Folder ID</Label>
            <Input
              id="gdrive-folder-id"
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
              placeholder="17V34sXoyXNYG9gb-NooxkTIDQdLMotZ5"
              className="font-mono text-xs"
            />
            <p className="text-[11px] text-muted-foreground">
              The ID after <code className="font-mono">/folders/</code> in your Google Drive folder URL.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="gdrive-retention">Rolling Retention</Label>
              <Input
                id="gdrive-retention"
                type="number"
                min={1}
                max={52}
                value={retentionCount}
                onChange={(e) => setRetentionCount(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground">
                Weekly backups kept (default: 5).
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gdrive-schedule">Cron Schedule</Label>
              <Input
                id="gdrive-schedule"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                placeholder="0 3 * * 0"
                className="font-mono text-xs"
              />
              <p className="text-[11px] text-muted-foreground">
                Default: Sun 3:00 AM.
              </p>
            </div>
          </div>

          {testResult && (
            <div
              className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                testResult.ok
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "border-destructive/30 bg-destructive/10 text-destructive"
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-medium">
                  {testResult.ok
                    ? `Connection succeeded (${testResult.source}). Found ${testResult.fileCount ?? 0} backup file(s) in folder.`
                    : "Connection test failed"}
                </p>
                {!testResult.ok && testResult.error && (
                  <p className="mt-1 opacity-90">{testResult.error}</p>
                )}
              </div>
            </div>
          )}
        </div>

        <SheetFooter className="border-t border-border px-6 py-4 flex flex-row items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleTest}
            disabled={testing || saving}
            className="gap-1.5"
          >
            {testing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Test Connection
          </Button>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Close
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={saving || testing}
              className="gap-1.5"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Settings
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
