"use client";

import { useEffect, useRef, useState } from "react";
import { Box, Eye, FileText, Loader2, Upload, ChevronDown, ChevronUp, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadMedia, type MediaUploadScope } from "@/lib/api-client";
import { Model3dViewer } from "@/components/common/model-3d-viewer";
import { Model3dDialog } from "@/components/common/model-3d-dialog";

/**
 * Generic single-file field (non-image): a URL text input (still editable
 * directly) plus a real "Upload" button that PUTs a file to the S3/MinIO
 * signed URL and fills the field with the resulting public URL. Used for
 * `previewPdf` (books category flip-preview) and `model3dUrl` (3D/AR
 * viewer asset) — see docs/backend/01-catalog-service.md §2.4. For images,
 * use `ImageUploadInput` instead (adds a thumbnail preview).
 */
export function FileUploadInput({
  value,
  onChange,
  scope,
  accept,
  placeholder = "https://…",
  label = "File",
}: {
  value: string;
  onChange: (url: string) => void;
  scope: MediaUploadScope;
  accept: string;
  placeholder?: string;
  label?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [showInlineViewer, setShowInlineViewer] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [localBlobUrl, setLocalBlobUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const is3dModel = scope === "model3d" || accept.includes(".glb") || accept.includes(".gltf");

  // Clean up any temporary local object URL on unmount or URL change
  useEffect(() => {
    return () => {
      if (localBlobUrl) {
        URL.revokeObjectURL(localBlobUrl);
      }
    };
  }, [localBlobUrl]);

  async function handleFile(file: File) {
    // Instant 0ms local preview for 3D model!
    if (is3dModel) {
      if (localBlobUrl) URL.revokeObjectURL(localBlobUrl);
      const blobUrl = URL.createObjectURL(file);
      setLocalBlobUrl(blobUrl);
    }

    setUploading(true);
    try {
      const publicUrl = await uploadMedia(file, scope);
      onChange(publicUrl);
      toast.success("File uploaded successfully!");
    } catch {
      toast.error("Upload failed. Please check network or retry.");
      setLocalBlobUrl(null);
    } finally {
      setUploading(false);
    }
  }

  // Active preview source: local blob URL while uploading, or the persisted value
  const previewSource = localBlobUrl || value;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Input
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            if (localBlobUrl) {
              URL.revokeObjectURL(localBlobUrl);
              setLocalBlobUrl(null);
            }
            onChange(e.target.value);
          }}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
            e.target.value = "";
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="shrink-0"
        >
          {uploading ? (
            <>
              <Loader2 data-icon="inline-start" className="animate-spin text-emerald-500" />
              Uploading…
            </>
          ) : (
            <>
              <Upload data-icon="inline-start" />
              Upload
            </>
          )}
        </Button>

        {is3dModel && previewSource ? (
          <>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="gap-1 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-500/30 shrink-0"
              onClick={() => setDialogOpen(true)}
            >
              <Eye className="size-3.5" />
              Preview 3D
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setShowInlineViewer(!showInlineViewer)}
              title={showInlineViewer ? "Hide Inline 3D View" : "Show Inline 3D View"}
              className="shrink-0"
            >
              {showInlineViewer ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
            </Button>
          </>
        ) : null}

        {value && !is3dModel ? (
          <a href={value} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground">
            <FileText className="size-4" />
          </a>
        ) : null}
      </div>

      {/* Live 3D Preview (Instant local blob while uploading, or saved URL) */}
      {is3dModel && previewSource && showInlineViewer && (
        <div className="relative mt-1 overflow-hidden rounded-xl border border-emerald-500/25 bg-muted/40 p-2 shadow-inner">
          <div className="mb-1.5 flex items-center justify-between px-1 text-xs">
            <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <Box className="size-3.5 animate-pulse text-emerald-500" />
              Live 3D Model Preview
              {uploading ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                  <Loader2 className="size-2.5 animate-spin" /> Uploading to storage...
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-2.5" /> Ready
                </span>
              )}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="h-6 text-[11px] text-muted-foreground"
              onClick={() => setDialogOpen(true)}
            >
              Full Modal Inspector ↗
            </Button>
          </div>
          <Model3dViewer src={previewSource} height={250} autoRotate={true} />
        </div>
      )}

      {is3dModel && previewSource && (
        <Model3dDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          modelUrl={previewSource}
          title={label || "3D Model Preview"}
        />
      )}
    </div>
  );
}
