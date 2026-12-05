"use client";

import { Box, Download, ExternalLink, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Model3dViewer } from "./model-3d-viewer";

interface Model3dDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  modelUrl: string | null | undefined;
  title?: string;
  sku?: string;
}

export function Model3dDialog({
  open,
  onOpenChange,
  modelUrl,
  title = "3D Model Preview",
  sku,
}: Model3dDialogProps) {
  if (!modelUrl) return null;

  const ext = modelUrl.split(".").pop()?.toUpperCase() || "GLB";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl sm:max-w-3xl p-6">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Box className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold flex items-center gap-2">
                {title}
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                  .{ext}
                </span>
              </DialogTitle>
              <DialogDescription className="text-xs">
                {sku ? `SKU: ${sku} • ` : ""}Interactive 3D / AR viewport inspector
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="mt-2 space-y-4">
          <Model3dViewer src={modelUrl} alt={title} height={420} autoRotate={true} />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t text-xs text-muted-foreground">
            <div className="flex items-center gap-2 font-mono truncate max-w-md">
              <span className="text-muted-foreground/60">Asset:</span>
              <span className="truncate">{modelUrl}</span>
            </div>

            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm" className="gap-1.5 h-8">
                <a href={modelUrl} target="_blank" rel="noreferrer">
                  <ExternalLink className="size-3.5" />
                  Open Raw
                </a>
              </Button>
              <Button asChild variant="secondary" size="sm" className="gap-1.5 h-8">
                <a href={modelUrl} target="_blank" rel="noreferrer" download>
                  <Download className="size-3.5" />
                  Download
                </a>
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
