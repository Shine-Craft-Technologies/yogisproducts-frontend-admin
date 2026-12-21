"use client";

import { Box } from "lucide-react";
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
              </DialogTitle>
              <DialogDescription className="text-xs">
                {sku ? `SKU: ${sku} — ` : ""}Interactive 3D Preview
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="mt-2">
          <Model3dViewer src={modelUrl} alt={title} height={420} autoRotate={true} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
