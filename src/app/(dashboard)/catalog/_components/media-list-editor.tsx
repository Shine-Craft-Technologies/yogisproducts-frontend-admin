"use client";

import { useRef, useState } from "react";
import { Loader2, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadMedia, type MediaUploadScope } from "@/lib/api-client";
import { ImageCropDialog } from "./image-crop-dialog";

const UPLOAD_CONCURRENCY = 4;

/** "page-2.png" sorts before "page-10.png", so ordered page scans stay in order. */
const byFileName = (a: File, b: File) =>
  a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });

/**
 * One row per image URL — editable directly (e.g. to paste an external
 * image) or filled by a real upload to the S3/MinIO-backed signed-URL flow
 * (docs/backend/01-catalog-service.md §2.4). Picking a single file opens the
 * crop dialog; picking (or dropping) several uploads them all as-is, sorted
 * by file name, and appends them in that order.
 */
export function MediaListEditor({
  urls,
  onChange,
  scope,
  placeholder = "https://…",
}: {
  urls: string[];
  onChange: (urls: string[]) => void;
  scope: MediaUploadScope;
  placeholder?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function update(index: number, value: string) {
    onChange(urls.map((u, i) => (i === index ? value : u)));
  }

  function remove(index: number) {
    onChange(urls.filter((_, i) => i !== index));
  }

  function add(url = "") {
    onChange([...urls, url]);
  }

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const publicUrl = await uploadMedia(file, scope);
      add(publicUrl);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleFiles(files: File[]) {
    const sorted = [...files].sort(byFileName);
    const results: (string | null)[] = new Array(sorted.length).fill(null);
    let next = 0;
    let done = 0;
    setUploading(true);
    setProgress({ done: 0, total: sorted.length });

    async function worker() {
      while (next < sorted.length) {
        const i = next++;
        try {
          results[i] = await uploadMedia(sorted[i], scope);
        } catch {
          results[i] = null;
        }
        done++;
        setProgress({ done, total: sorted.length });
      }
    }

    try {
      await Promise.all(
        Array.from({ length: Math.min(UPLOAD_CONCURRENCY, sorted.length) }, worker),
      );
      const uploaded = results.filter((u): u is string => !!u);
      const failed = sorted.filter((_, i) => !results[i]).map((f) => f.name);
      if (uploaded.length) onChange([...urls, ...uploaded]);
      if (failed.length) {
        toast.error(`${failed.length} of ${sorted.length} uploads failed`, {
          description: failed.join(", "),
        });
      } else {
        toast.success(`${uploaded.length} images uploaded`);
      }
    } finally {
      setUploading(false);
      setProgress(null);
    }
  }

  function pickFiles(list: FileList | null) {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith("image/"));
    if (files.length === 1) setPendingFile(files[0]);
    else if (files.length > 1) void handleFiles(files);
  }

  return (
    <div
      className={`flex flex-col gap-2 rounded-md transition-colors ${
        dragOver ? "bg-primary/5 outline-2 outline-dashed outline-primary/50 outline-offset-4" : ""
      }`}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOver(false);
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        setDragOver(false);
        if (!uploading) pickFiles(e.dataTransfer.files);
      }}
    >
      {urls.map((url, i) => (
        <div key={i} className="flex min-w-0 items-center gap-2">
          <Input
            className="min-w-0 flex-1"
            placeholder={placeholder}
            value={url}
            onChange={(e) => update(i, e.target.value)}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => remove(i)}
            aria-label="Remove URL"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            pickFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <Button type="button" variant="outline" size="sm" onClick={() => add()} className="w-fit">
          <Plus data-icon="inline-start" />
          Add URL
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="w-fit"
        >
          {uploading ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <Upload data-icon="inline-start" />}
          {progress ? `Uploading ${progress.done}/${progress.total}…` : "Upload"}
        </Button>
        <span className="text-xs text-muted-foreground">
          Select or drop multiple images at once
        </span>
      </div>
      <ImageCropDialog
        file={pendingFile}
        onCancel={() => setPendingFile(null)}
        onConfirm={async (processed) => {
          await handleFile(processed);
          setPendingFile(null);
        }}
      />
    </div>
  );
}
