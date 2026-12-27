/**
 * Mirrors backend/libs/contracts/src/admin/patterns.ts's ExportJobResponse,
 * plus the raw Prisma fields (`requestedBy`) that admin-bff's controllers
 * return as-is (see apps/admin-bff/src/exports/exports.controller.ts +
 * export-job.repository.ts — `getExportStatus`/`createExportByTypeSync`
 * return the Prisma row directly, not a mapped DTO).
 *
 * `full_backup` is a distinct job type (own `POST /admin/backups` /
 * `GET /admin/backups` / `GET /admin/backups/:id` routes, see
 * `use-export-history.ts`) — kept out of `EXPORT_JOB_TYPE_VALUES` since
 * that list is specifically the `by-type/:type` generate route's options.
 */
export const EXPORT_JOB_TYPE_VALUES = [
  "orders_csv",
  "orders_pdf",
  "products_csv",
] as const;
export type ExportJobTypeValue = (typeof EXPORT_JOB_TYPE_VALUES)[number];

export const EXPORT_TIMEFRAME_VALUES = [
  "week",
  "month",
  "quarter",
  "year",
  "all",
] as const;
export type ExportTimeframeValue = (typeof EXPORT_TIMEFRAME_VALUES)[number];

export type ExportJobStatus = "queued" | "processing" | "completed" | "failed";

export interface ExportFilters {
  timeframe: ExportTimeframeValue;
  category?: string;
  subCategory?: string;
}

/**
 * Response from `GET /admin/exports/:type`. When the job finishes inside
 * admin-bff's internal ~8s sync-wait budget, this is the completed (or
 * failed) job. When it doesn't, admin-bff returns the still-processing job
 * with `pollUrl` set — but api-gateway does not proxy `GET /exports/:id`,
 * so `pollUrl` cannot actually be followed from here (see NOTE above).
 */
export interface ExportJob {
  id: string;
  type: ExportJobTypeValue;
  status: ExportJobStatus;
  fileUrl?: string | null;
  errorReason?: string | null;
  requestedBy?: string | null;
  createdAt: string;
  completedAt?: string | null;
  pollUrl?: string;
}

export const EXPORT_TYPE_LABELS: Record<ExportJobTypeValue, string> = {
  orders_csv: "Orders (CSV)",
  orders_pdf: "Orders (PDF)",
  products_csv: "Products (CSV)",
};

/** `full_backup` jobs share the same row shape but `type` isn't one of `ExportJobTypeValue`. */
export interface BackupJob extends Omit<ExportJob, "type"> {
  type: "full_backup";
}

export interface DriveBackupFile {
  id: string;
  name: string;
  size: number | null;
  createdTime: string;
  webViewLink: string | null;
}

export interface GoogleDriveBackupsResponse {
  configured: boolean;
  source: "database" | "env";
  updatedAt: string | null;
  clientId: string | null;
  folderId: string | null;
  retentionCount: number;
  schedule: string;
  hasClientId: boolean;
  hasClientSecret: boolean;
  hasRefreshToken: boolean;
  missingFields: string[];
  items: DriveBackupFile[];
}

export interface GoogleDriveTestResult {
  ok: boolean;
  source: "database" | "env";
  folderId: string | null;
  retentionCount: number;
  fileCount?: number;
  error?: string;
}

export const EXPORT_TIMEFRAME_LABELS: Record<ExportTimeframeValue, string> = {
  week: "Past week",
  month: "Past month",
  quarter: "Past quarter",
  year: "Past year",
  all: "All time",
};
