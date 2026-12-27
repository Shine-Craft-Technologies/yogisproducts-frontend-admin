"use client";

import { useEffect, useState, useRef } from "react";
import {
  Download,
  Loader2,
  RefreshCw,
  Trash2,
  ShieldCheck,
  PackageCheck,
  FileSpreadsheet,
  FileText,
  Archive,
  Info,
  CheckCircle2,
  CloudUpload,
  ExternalLink,
  HardDrive,
  Settings2,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { api, ApiError, type PaginatedResult } from "@/lib/api-client";
import { getAuthState } from "@/store/auth";
import { DriveConfigSheet } from "./drive-config-sheet";
import {
  EXPORT_JOB_TYPE_VALUES,
  EXPORT_TIMEFRAME_VALUES,
  EXPORT_TYPE_LABELS,
  EXPORT_TIMEFRAME_LABELS,
  type BackupJob,
  type DriveBackupFile,
  type ExportJob,
  type ExportJobTypeValue,
  type ExportTimeframeValue,
  type GoogleDriveBackupsResponse,
} from "@/types/exports";

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "https://api.ecom.rimuru.sbs";

function TableLoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 py-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 py-2 border-b border-border/50 last:border-0">
          <div className="flex items-center gap-2 flex-1">
            <Skeleton className="h-4 w-4 rounded" />
            <Skeleton className="h-4 w-40" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-7 w-20 rounded-md" />
        </div>
      ))}
    </div>
  );
}

function StatusBadge({ status }: { status: ExportJob["status"] }) {
  switch (status) {
    case "completed":
      return (
        <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="mr-1 h-3 w-3" /> Ready
        </Badge>
      );
    case "processing":
      return (
        <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400">
          <Loader2 className="mr-1 h-3 w-3 animate-spin" /> Processing
        </Badge>
      );
    case "failed":
      return <Badge variant="destructive">Failed</Badge>;
    case "queued":
    default:
      return <Badge variant="secondary">Queued</Badge>;
  }
}

async function downloadExportFile(isBackup: boolean, id: string, defaultName: string) {
  try {
    const auth = getAuthState();
    const headers: Record<string, string> = {};
    if (auth?.accessToken) {
      headers.Authorization = `Bearer ${auth.accessToken}`;
    }

    const endpoint = isBackup
      ? `${API_URL}/admin/backups/download/${id}`
      : `${API_URL}/admin/exports/download/${id}`;

    toast.info("Preparing file download...");

    const res = await fetch(endpoint, { headers });
    if (!res.ok) throw new Error(`Download failed (${res.status})`);

    const disposition = res.headers.get("content-disposition");
    let fileName = defaultName;
    if (disposition && disposition.includes("filename=")) {
      const match = disposition.match(/filename="?([^"]+)"?/);
      if (match?.[1]) fileName = match[1];
    }

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
    toast.success("Download started");
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Failed to download file");
  }
}

function JobHistoryTable({
  jobs,
  typeLabels,
  isBackup,
  onDelete,
}: {
  jobs: (ExportJob | BackupJob)[];
  typeLabels: Record<string, string>;
  isBackup?: boolean;
  onDelete: (id: string, isBackup: boolean) => Promise<void>;
}) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (jobs.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">No archive jobs recorded yet.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Type</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Created</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {jobs.map((job) => (
          <TableRow key={job.id}>
            <TableCell className="font-medium">
              <div className="flex items-center gap-2">
                {isBackup ? (
                  <Archive className="h-4 w-4 text-primary" />
                ) : job.type.includes("pdf") ? (
                  <FileText className="h-4 w-4 text-rose-500" />
                ) : (
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                )}
                <span>{typeLabels[job.type] ?? job.type}</span>
              </div>
            </TableCell>
            <TableCell>
              <StatusBadge status={job.status} />
            </TableCell>
            <TableCell className="text-xs text-muted-foreground">
              {new Date(job.createdAt).toLocaleString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </TableCell>
            <TableCell className="text-right">
              <div className="flex items-center justify-end gap-1.5">
                {job.status === "completed" && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1 text-xs"
                    onClick={() =>
                      downloadExportFile(
                        Boolean(isBackup),
                        job.id,
                        isBackup ? `ecom_backup_${job.id.slice(0, 8)}.zip` : `export_${job.id}.csv`
                      )
                    }
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </Button>
                )}

                {job.status === "processing" && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground mr-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> In progress
                  </span>
                )}

                {job.status === "failed" && (
                  <span className="text-xs text-destructive mr-2 truncate max-w-[120px]">
                    {job.errorReason ?? "Failed"}
                  </span>
                )}

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                      disabled={deletingId === job.id}
                    >
                      {deletingId === job.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Backup Archive?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently remove this archive file from the VPS storage disk and delete its history record.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        onClick={async () => {
                          setDeletingId(job.id);
                          await onDelete(job.id, Boolean(isBackup));
                          setDeletingId(null);
                        }}
                      >
                        Delete File
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function ExportsPage() {
  const [type, setType] = useState<ExportJobTypeValue>("orders_csv");
  const [timeframe, setTimeframe] = useState<ExportTimeframeValue>("month");
  const [category, setCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [exportHistory, setExportHistory] = useState<ExportJob[]>([]);
  const [backupHistory, setBackupHistory] = useState<BackupJob[]>([]);
  const [driveState, setDriveState] = useState<GoogleDriveBackupsResponse | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [backingUp, setBackingUp] = useState(false);
  const [backingUpDrive, setBackingUpDrive] = useState(false);
  const [deletingDriveId, setDeletingDriveId] = useState<string | null>(null);
  const [driveConfigOpen, setDriveConfigOpen] = useState(false);

  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  async function loadHistory(showLoading = false) {
    if (showLoading) setLoadingHistory(true);
    try {
      const [exports, backups, drive] = await Promise.all([
        api.get<PaginatedResult<ExportJob>>("/admin/exports", { page: 1, pageSize: 15 }),
        api.get<PaginatedResult<BackupJob>>("/admin/backups", { page: 1, pageSize: 5 }),
        api
          .get<GoogleDriveBackupsResponse>("/admin/backups/google-drive")
          .catch(() => null),
      ]);
      setExportHistory(exports.items);
      setBackupHistory(backups.items);
      if (drive) setDriveState(drive);

      // Check if any job is currently in progress
      const hasActiveJobs =
        exports.items.some((j) => j.status === "processing" || j.status === "queued") ||
        backups.items.some((j) => j.status === "processing" || j.status === "queued");

      if (hasActiveJobs && !pollingRef.current) {
        pollingRef.current = setInterval(() => {
          void loadHistory(false);
        }, 3000);
      } else if (!hasActiveJobs && pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to load job history");
    } finally {
      if (showLoading) setLoadingHistory(false);
    }
  }

  useEffect(() => {
    void loadHistory(true);
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  async function runExport() {
    setSubmitting(true);
    try {
      await api.get<ExportJob>(`/admin/exports/${type}`, {
        timeframe,
        category: category.trim() || undefined,
        subCategory: subCategory.trim() || undefined,
      });
      toast.success("Export job queued in background");
      void loadHistory(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to start export");
    } finally {
      setSubmitting(false);
    }
  }

  async function runBackup() {
    setBackingUp(true);
    try {
      await api.post("/admin/backups", {});
      toast.success("Full system disaster-recovery backup started in background!");
      void loadHistory(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to queue backup");
    } finally {
      setBackingUp(false);
    }
  }

  async function runDriveBackup() {
    setBackingUpDrive(true);
    try {
      await api.post("/admin/backups/google-drive", {});
      toast.success("Weekly Google Drive backup queued! Oldest backup beyond the 5-week limit will be pruned after upload.");
      void loadHistory(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to queue Google Drive backup");
    } finally {
      setBackingUpDrive(false);
    }
  }

  async function handleDeleteDriveFile(fileId: string) {
    setDeletingDriveId(fileId);
    try {
      await api.delete(`/admin/backups/google-drive/${fileId}`);
      toast.success("Backup deleted from Google Drive");
      void loadHistory(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete Drive backup");
    } finally {
      setDeletingDriveId(null);
    }
  }

  async function handleDelete(id: string, isBackup: boolean) {
    try {
      if (isBackup) {
        await api.delete(`/admin/backups/${id}`);
      } else {
        await api.delete(`/admin/exports/${id}`);
      }
      toast.success("Archive and file deleted from server disk");
      void loadHistory(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete backup");
    }
  }

  return (
    <div className="flex flex-col gap-8 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Data Exports &amp; Full System Backups</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Generate custom data extracts or create a complete 1-click disaster recovery archive.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadHistory(true)}
          disabled={loadingHistory}
          className="gap-1.5"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingHistory ? "animate-spin" : ""}`} /> Refresh History
        </Button>
      </div>

      {/* Disaster Recovery Backup Callout */}
      <Card className="border-primary/20 bg-gradient-to-br from-card via-card to-primary/5 shadow-md">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
              <Archive className="h-6 w-6" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold">1-Click Full System Disaster Recovery Backup</CardTitle>
              <CardDescription>
                Zero-friction server migration &amp; complete data preservation.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            Clicking the button below dispatches a background task that bundles:
          </p>
          <div className="grid gap-2 sm:grid-cols-2 text-xs">
            <div className="flex items-start gap-2 rounded-lg border border-border bg-background/80 p-3">
              <ShieldCheck className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <span className="font-semibold text-foreground">Complete PostgreSQL Dump (database_dump.sql)</span>
                <p className="text-muted-foreground mt-0.5">All tables across 6 schemas (catalog, pricing, order, identity, content, admin).</p>
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-lg border border-border bg-background/80 p-3">
              <PackageCheck className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div>
                <span className="font-semibold text-foreground">Entire Uploads Folder (uploads/)</span>
                <p className="text-muted-foreground mt-0.5">Every single uploaded product image, category icon, scene, kit, 3D model, and document.</p>
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4 bg-muted/20">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Info className="h-4 w-4 text-primary shrink-0" />
            <span>Restore anywhere by extracting the zip and running: <code className="font-mono bg-muted px-1.5 py-0.5 rounded">psql &lt; database_dump.sql</code></span>
          </div>
          <Button
            size="default"
            onClick={runBackup}
            disabled={backingUp}
            className="gap-2 shadow-sm font-semibold"
          >
            {backingUp ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Archive className="h-4 w-4" />
            )}
            {backingUp ? "Generating Backup..." : "Create Full System Backup (.ZIP)"}
          </Button>
        </CardFooter>
      </Card>

      {/* Weekly Google Drive Backup (5-Week Rolling Retention) */}
      <Card className="shadow-sm">
        <CardHeader className="flex flex-wrap flex-row items-start justify-between gap-4 pb-3">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-muted p-2.5 text-foreground">
              <HardDrive className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-base font-semibold">
                  Weekly Google Drive Backup
                </CardTitle>
                {driveState?.configured ? (
                  <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                    Connected ({driveState.source === "database" ? "DB" : "Env"})
                  </Badge>
                ) : (
                  <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400">
                    Awaiting Credentials
                  </Badge>
                )}
              </div>
              <CardDescription className="mt-1">
                Automatically uploads every week (cron:{" "}
                <code className="font-mono text-xs bg-muted px-1 py-0.5 rounded">
                  {driveState?.schedule ?? "0 3 * * 0"}
                </code>
                ) and keeps the latest{" "}
                <strong>{driveState?.retentionCount ?? 5} weekly backups</strong>. When backup #
                {(driveState?.retentionCount ?? 5) + 1} is uploaded, the oldest one is automatically removed.
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDriveConfigOpen(true)}
              className="gap-1.5"
            >
              <Settings2 className="h-4 w-4" /> Configure
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={runDriveBackup}
              disabled={backingUpDrive || !driveState?.configured}
              className="gap-2"
            >
              {backingUpDrive ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CloudUpload className="h-4 w-4" />
              )}
              {backingUpDrive ? "Uploading..." : "Backup to Drive Now"}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loadingHistory ? (
            <TableLoadingSkeleton rows={3} />
          ) : !driveState?.configured ? (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
              <div>
                <p className="font-medium text-foreground">
                  Google Drive credentials are not configured yet.
                </p>
                <p className="mt-1 text-xs">
                  Click <strong className="text-foreground">Configure</strong> to paste the OAuth Client ID, Secret, Refresh Token, and Folder ID. They will be stored AES-256-GCM encrypted in the database.
                </p>
                {driveState?.missingFields && driveState.missingFields.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {driveState.missingFields.map((key) => (
                      <code
                        key={key}
                        className="rounded border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-foreground"
                      >
                        {key}
                      </code>
                    ))}
                  </div>
                )}
              </div>
              <Button
                size="sm"
                onClick={() => setDriveConfigOpen(true)}
                className="gap-1.5 shrink-0"
              >
                <Settings2 className="h-4 w-4" /> Configure Google Drive
              </Button>
            </div>
          ) : driveState.items.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Connected to Google Drive, but no weekly backup files have been uploaded yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Archive Name</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Uploaded</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {driveState.items.map((file: DriveBackupFile) => (
                  <TableRow key={file.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Archive className="h-4 w-4 text-primary shrink-0" />
                        <span className="truncate max-w-[300px]">{file.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatBytes(file.size)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(file.createdTime).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {file.webViewLink && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1 text-xs"
                            asChild
                          >
                            <a href={file.webViewLink} target="_blank" rel="noreferrer">
                              <ExternalLink className="h-3.5 w-3.5" /> Open
                            </a>
                          </Button>
                        )}
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                              disabled={deletingDriveId === file.id}
                            >
                              {deletingDriveId === file.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5" />
                              )}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Backup from Google Drive?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently delete <span className="font-mono text-xs">{file.name}</span> from your Google Drive backup folder.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => void handleDeleteDriveFile(file.id)}
                              >
                                Delete from Drive
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Exports & Reports Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Custom Report Generator</CardTitle>
            <CardDescription>Export orders and catalog datasets to CSV or PDF.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="export-type">Dataset &amp; Format</Label>
              <Select value={type} onValueChange={(v) => setType(v as ExportJobTypeValue)}>
                <SelectTrigger id="export-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXPORT_JOB_TYPE_VALUES.map((v) => (
                    <SelectItem key={v} value={v}>
                      {EXPORT_TYPE_LABELS[v]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="export-timeframe">Date Range</Label>
              <Select value={timeframe} onValueChange={(v) => setTimeframe(v as ExportTimeframeValue)}>
                <SelectTrigger id="export-timeframe" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXPORT_TIMEFRAME_VALUES.map((v) => (
                    <SelectItem key={v} value={v}>
                      {EXPORT_TIMEFRAME_LABELS[v]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {type === "products_csv" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="export-category">Category filter</Label>
                  <Input
                    id="export-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="e.g. singing-bowls"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="export-subcategory">Sub-category</Label>
                  <Input
                    id="export-subcategory"
                    value={subCategory}
                    onChange={(e) => setSubCategory(e.target.value)}
                    placeholder="optional"
                  />
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter className="border-t border-border pt-4">
            <Button onClick={runExport} disabled={submitting} className="w-full gap-2">
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {submitting ? "Queuing Export..." : "Generate &amp; Download"}
            </Button>
          </CardFooter>
        </Card>

        {/* Backups History */}
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-semibold">Full System Backup Archives</CardTitle>
              <CardDescription>
                Weekly VPS backups (rolling max {driveState?.retentionCount ?? 5} files; oldest removed when #{(driveState?.retentionCount ?? 5) + 1} completes)
              </CardDescription>
            </div>
            <Badge variant="secondary" className="font-mono text-xs shrink-0">
              {backupHistory.length} / {driveState?.retentionCount ?? 5} files
            </Badge>
          </CardHeader>
          <CardContent>
            {loadingHistory ? (
              <TableLoadingSkeleton rows={3} />
            ) : (
              <JobHistoryTable
                jobs={backupHistory}
                typeLabels={{ full_backup: "Master ZIP Backup (DB + Uploads)" }}
                isBackup={true}
                onDelete={handleDelete}
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Reports History */}
      <Card className="shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base font-semibold">Past Report Exports</CardTitle>
            <CardDescription>Generated CSV &amp; PDF files</CardDescription>
          </div>
          <Badge variant="secondary" className="font-mono text-xs">
            {exportHistory.length} exports
          </Badge>
        </CardHeader>
        <CardContent>
          {loadingHistory ? (
            <TableLoadingSkeleton rows={4} />
          ) : (
            <JobHistoryTable
              jobs={exportHistory}
              typeLabels={EXPORT_TYPE_LABELS}
              isBackup={false}
              onDelete={handleDelete}
            />
          )}
        </CardContent>
      </Card>
      <DriveConfigSheet
        open={driveConfigOpen}
        onOpenChange={setDriveConfigOpen}
        driveState={driveState}
        onSaved={() => loadHistory(false)}
      />
    </div>
  );
}
