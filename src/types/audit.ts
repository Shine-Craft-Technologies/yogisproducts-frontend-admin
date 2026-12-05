/**
 * Mirrors backend/apps/admin-bff/src/audit/audit.repository.ts's AuditLogEntry
 * Prisma model (append-only), as returned verbatim by
 * `GET /admin/audit-log` -> admin-bff's `GET /audit`.
 */
export interface AuditLogEntry {
  id: string;
  actorUserId: string | null;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string;
  beforeJson: unknown;
  afterJson: unknown;
  sourceService: string;
  createdAt: string;
}

/** Mirrors backend/libs/contracts/src/admin/patterns.ts's AuditLogQueryDto. */
export interface AuditLogQuery {
  page?: number;
  pageSize?: number;
  actorUserId?: string;
  entityType?: string;
  entityId?: string;
  dateFrom?: string;
  dateTo?: string;
}
