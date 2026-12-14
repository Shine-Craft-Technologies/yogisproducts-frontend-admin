"use client";

import { useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadMedia, type MediaUploadScope } from "@/lib/api-client";
import { ImageCropDialog } from "./image-crop-dialog";

/**
 * Single-image field: a URL text input (still editable directly, e.g. to
 * paste an external image) plus a real "Upload" button that PUTs a file to
 * the S3/MinIO-backed signed URL and fills the field with the resulting
 * public URL. See docs/backend/01-catalog-service.md §2.4.
 */
export function ImageUploadInput({
  value,
  onChange,
  scope,
  placeholder = "https://…",
}: {
  value: string;
  onChange: (url: string) => void;
  scope: MediaUploadScope;
  placeholder?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const publicUrl = await uploadMedia(file, scope);
      onChange(publicUrl);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <Input className="min-w-0 flex-1" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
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
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
        >
          {uploading ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <Upload data-icon="inline-start" />}
          Upload
        </Button>
      </div>
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element -- arbitrary external/S3 URLs, not a known Next.js image loader domain
        <img src={value} alt="" className="h-20 w-20 rounded-md border bg-muted object-contain" />
      ) : null}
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
