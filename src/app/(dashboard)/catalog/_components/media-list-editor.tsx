"use client";

import { useRef, useState } from "react";
import { Loader2, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadMedia, type MediaUploadScope } from "@/lib/api-client";
import { ImageCropDialog } from "./image-crop-dialog";

/**
 * One row per image URL — editable directly (e.g. to paste an external
 * image) or filled by a real upload to the S3/MinIO-backed signed-URL flow
 * (docs/backend/01-catalog-service.md §2.4).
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
  const [pendingFile, setPendingFile] = useState<File | null>(null);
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

  return (
    <div className="flex flex-col gap-2">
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
      <div className="flex items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) setPendingFile(file);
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
          Upload
        </Button>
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
