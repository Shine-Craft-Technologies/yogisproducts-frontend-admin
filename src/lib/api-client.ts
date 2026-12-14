import { getAuthState } from "@/store/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

/** Mirrors backend/libs/common/src/filters/all-exceptions.filter.ts's ErrorResponseBody. */
export interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}

export class ApiError extends Error {
  readonly statusCode: number;
  readonly error: string;
  readonly body: ApiErrorBody;

  constructor(body: ApiErrorBody) {
    super(Array.isArray(body.message) ? body.message.join(", ") : body.message);
    this.name = "ApiError";
    this.statusCode = body.statusCode;
    this.error = body.error;
    this.body = body;
  }
}

/** Mirrors backend/libs/common/src/dto/pagination.dto.ts's PaginatedResult. */
export interface PaginatedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  /** Skip attaching the Authorization header (login/register/refresh). */
  skipAuth?: boolean;
  /** Skip the automatic 401 -> refresh -> retry cycle (the refresh call itself). */
  skipRefresh?: boolean;
}

function buildUrl(path: string, query?: RequestOptions["query"]) {
  const url = new URL(path.replace(/^\//, ""), `${API_URL}/`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

let refreshInFlight: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  const { refreshToken, setTokens, clear } = getAuthState();
  if (!refreshToken) return false;

  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await fetch(buildUrl("/auth/refresh"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) {
          clear();
          return false;
        }
        const data = (await res.json()) as {
          accessToken: string;
          refreshToken: string;
        };
        setTokens(data);
        return true;
      } catch {
        clear();
        return false;
      } finally {
        refreshInFlight = null;
      }
    })();
  }
  return refreshInFlight;
}

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, query, skipAuth, skipRefresh } = options;
  const { accessToken } = getAuthState();

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (!skipAuth && accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const res = await fetch(buildUrl(path, query), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && !skipAuth && !skipRefresh) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return apiFetch<T>(path, { ...options, skipRefresh: true });
    }
  }

  if (!res.ok) {
    let errorBody: ApiErrorBody;
    try {
      errorBody = (await res.json()) as ApiErrorBody;
    } catch {
      errorBody = {
        statusCode: res.status,
        error: res.statusText,
        message: res.statusText,
        path,
        timestamp: new Date().toISOString(),
      };
    }
    throw new ApiError(errorBody);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(path: string, query?: RequestOptions["query"]) =>
    apiFetch<T>(path, { method: "GET", query }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiFetch<T>(path, { ...options, method: "POST", body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiFetch<T>(path, { ...options, method: "PATCH", body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiFetch<T>(path, { ...options, method: "PUT", body }),
  delete: <T>(path: string, options?: RequestOptions) =>
    apiFetch<T>(path, { ...options, method: "DELETE" }),
};

/** Mirrors backend/libs/contracts/src/catalog/patterns.ts's MediaUploadUrlDto. */
interface MediaUploadUrlDto {
  uploadUrl: string;
  publicUrl: string;
  expiresAt: string;
}

export type MediaUploadScope =
  | "product"
  | "category"
  | "kit"
  | "scene"
  | "curation"
  | "campaign"
  | "model3d"
  | "document"
  | "invoice";

/**
 * Real file upload: signs a URL via `POST /admin/media/sign-upload` (proxies
 * to catalog-service's S3/MinIO-backed provider — see
 * docs/backend/01-catalog-service.md §2.4), then PUTs the file bytes
 * directly to that URL (a real S3-compatible endpoint, not through
 * api-gateway). Returns the public URL to save on the catalog record.
 */
export async function uploadMedia(file: File, scope: MediaUploadScope): Promise<string> {
  const contentType =
    file.type ||
    (file.name.endsWith(".glb")
      ? "model/gltf-binary"
      : file.name.endsWith(".gltf")
      ? "model/gltf+json"
      : file.name.endsWith(".usdz")
      ? "model/vnd.usdz+zip"
      : "application/octet-stream");

  const { uploadUrl, publicUrl } = await api.post<MediaUploadUrlDto>("/admin/media/sign-upload", {
    filename: file.name,
    contentType,
    scope,
  });

  // If the backend signed URL points to localhost/127.0.0.1 (e.g. default STORAGE_UPLOAD_URL),
  // rewrite its origin to API_URL so the browser PUTs to the live api-gateway.
  const normalizeMediaUrl = (raw: string): string => {
    try {
      const parsed = new URL(raw);
      if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
        const apiOrigin = new URL(API_URL).origin;
        return `${apiOrigin}${parsed.pathname}${parsed.search}`;
      }
      return raw;
    } catch {
      return raw;
    }
  };

  const targetUploadUrl = normalizeMediaUrl(uploadUrl);
  const targetPublicUrl = normalizeMediaUrl(publicUrl);

  const putRes = await fetch(targetUploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: file,
  });
  if (!putRes.ok) {
    throw new Error(`Upload failed (${putRes.status})`);
  }

  return targetPublicUrl;
}

/** Fetches all pages of a paginated endpoint sequentially until `hasMore` is false. */
export async function fetchAllPages<T>(path: string, pageSize = 100): Promise<T[]> {
  const all: T[] = [];
  let page = 1;
  while (true) {
    const data = await api.get<PaginatedResult<T>>(path, { page, pageSize });
    all.push(...data.items);
    if (!data.hasMore || data.items.length === 0 || all.length >= data.total) {
      break;
    }
    page += 1;
  }
  return all;
}
