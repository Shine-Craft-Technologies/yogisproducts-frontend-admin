"use client";

import { useEffect, useRef, useState } from "react";
import { Crop, Loader2, Maximize2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type AspectPreset = {
  id: string;
  label: string;
  ratio: number | null; // null = original image aspect
};

const ASPECT_PRESETS: AspectPreset[] = [
  { id: "original", label: "Original", ratio: null },
  { id: "free", label: "Free", ratio: null },
  { id: "1:1", label: "1:1", ratio: 1 },
  { id: "3:2", label: "3:2", ratio: 3 / 2 },
  { id: "4:3", label: "4:3", ratio: 4 / 3 },
  { id: "16:9", label: "16:9", ratio: 16 / 9 },
  { id: "4:5", label: "4:5", ratio: 4 / 5 },
];

type FreeRect = { x: number; y: number; w: number; h: number }; // percentages 0..100
type HandleKind = "move" | "nw" | "ne" | "sw" | "se" | "n" | "s" | "e" | "w";

export function ImageCropDialog({
  file,
  onCancel,
  onConfirm,
}: {
  file: File | null;
  onCancel: () => void;
  onConfirm: (processedFile: File) => Promise<void> | void;
}) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 1, h: 1 });
  const [presetId, setPresetId] = useState<string>("original");
  const [fitMode, setFitMode] = useState<"cover" | "contain">("cover");
  const [zoom, setZoom] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [freeRect, setFreeRect] = useState<FreeRect>({ x: 5, y: 5, w: 90, h: 90 });
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const dragStartRef = useRef<{ mx: number; my: number; ox: number; oy: number } | null>(null);
  const freeDragRef = useRef<{
    kind: HandleKind;
    mx: number;
    my: number;
    rect: FreeRect;
    boxW: number;
    boxH: number;
  } | null>(null);
  const freeStageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!file) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    setPresetId("original");
    setFitMode("cover");
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setFreeRect({ x: 5, y: 5, w: 90, h: 90 });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const isFree = presetId === "free";
  const activePreset = ASPECT_PRESETS.find((p) => p.id === presetId) ?? ASPECT_PRESETS[0];
  const targetRatio =
    activePreset.ratio ?? (naturalSize.h > 0 ? naturalSize.w / naturalSize.h : 1);

  async function handleConfirm(useOriginal: boolean) {
    if (!file) return;
    if (
      useOriginal ||
      (presetId === "original" && zoom === 1 && offset.x === 0 && offset.y === 0)
    ) {
      setSubmitting(true);
      try {
        await onConfirm(file);
      } finally {
        setSubmitting(false);
      }
      return;
    }
    if (!objectUrl) return;
    setSubmitting(true);
    try {
      const img = new Image();
      img.src = objectUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Image load failed"));
      });

      const canvas = canvasRef.current ?? document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        await onConfirm(file);
        return;
      }

      if (isFree) {
        const sx = Math.round((freeRect.x / 100) * img.naturalWidth);
        const sy = Math.round((freeRect.y / 100) * img.naturalHeight);
        const sw = Math.max(1, Math.round((freeRect.w / 100) * img.naturalWidth));
        const sh = Math.max(1, Math.round((freeRect.h / 100) * img.naturalHeight));
        const scale = sw > 1600 ? 1600 / sw : 1;
        canvas.width = Math.max(1, Math.round(sw * scale));
        canvas.height = Math.max(1, Math.round(sh * scale));
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      } else {
        const outW = Math.min(1600, Math.max(400, img.naturalWidth));
        const outH = Math.round(outW / targetRatio);
        canvas.width = outW;
        canvas.height = outH;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, outW, outH);

        const scaleBase =
          fitMode === "cover"
            ? Math.max(outW / img.naturalWidth, outH / img.naturalHeight)
            : Math.min(outW / img.naturalWidth, outH / img.naturalHeight);
        const scale = scaleBase * zoom;
        const drawW = img.naturalWidth * scale;
        const drawH = img.naturalHeight * scale;
        const dx = (outW - drawW) / 2 + (offset.x / 100) * outW;
        const dy = (outH - drawH) / 2 + (offset.y / 100) * outH;
        ctx.drawImage(img, dx, dy, drawW, drawH);
      }

      const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, mime, 0.92),
      );
      if (!blob) {
        await onConfirm(file);
        return;
      }
      const ext = mime === "image/png" ? ".png" : ".jpg";
      const baseName = file.name.replace(/\.[^.]+$/, "");
      const outFile = new File([blob], `${baseName}${ext}`, { type: mime });
      await onConfirm(outFile);
    } finally {
      setSubmitting(false);
    }
  }

  function startFreeDrag(kind: HandleKind, e: React.PointerEvent) {
    e.stopPropagation();
    const box = freeStageRef.current?.getBoundingClientRect();
    if (!box || box.width === 0 || box.height === 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    freeDragRef.current = {
      kind,
      mx: e.clientX,
      my: e.clientY,
      rect: { ...freeRect },
      boxW: box.width,
      boxH: box.height,
    };
  }

  function moveFreeDrag(e: React.PointerEvent) {
    const st = freeDragRef.current;
    if (!st) return;
    const dx = ((e.clientX - st.mx) / st.boxW) * 100;
    const dy = ((e.clientY - st.my) / st.boxH) * 100;
    const MIN = 8;
    let { x, y, w, h } = st.rect;

    if (st.kind === "move") {
      x = Math.max(0, Math.min(100 - w, x + dx));
      y = Math.max(0, Math.min(100 - h, y + dy));
    } else {
      if (st.kind.includes("w")) {
        const nx = Math.max(0, Math.min(x + w - MIN, x + dx));
        w = w + (x - nx);
        x = nx;
      }
      if (st.kind.includes("e")) {
        w = Math.max(MIN, Math.min(100 - x, w + dx));
      }
      if (st.kind.includes("n")) {
        const ny = Math.max(0, Math.min(y + h - MIN, y + dy));
        h = h + (y - ny);
        y = ny;
      }
      if (st.kind.includes("s")) {
        h = Math.max(MIN, Math.min(100 - y, h + dy));
      }
    }
    setFreeRect({ x, y, w, h });
  }

  function endFreeDrag() {
    freeDragRef.current = null;
  }

  return (
    <Dialog open={file !== null} onOpenChange={(open) => !open && !submitting && onCancel()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crop className="size-4" />
            Crop &amp; adjust image fit
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {ASPECT_PRESETS.map((p) => (
              <Button
                key={p.id}
                type="button"
                size="xs"
                variant={presetId === p.id ? "default" : "outline"}
                onClick={() => {
                  setPresetId(p.id);
                  setOffset({ x: 0, y: 0 });
                  if (p.id === "free") {
                    setFreeRect({ x: 5, y: 5, w: 90, h: 90 });
                  }
                }}
              >
                {p.label}
              </Button>
            ))}
            {!isFree && (
              <div className="ml-auto flex items-center gap-1">
                <Button
                  type="button"
                  size="xs"
                  variant={fitMode === "cover" ? "secondary" : "ghost"}
                  onClick={() => setFitMode("cover")}
                >
                  Fill / Crop
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant={fitMode === "contain" ? "secondary" : "ghost"}
                  onClick={() => setFitMode("contain")}
                >
                  <Maximize2 className="mr-1 size-3" />
                  Fit
                </Button>
              </div>
            )}
          </div>

          {isFree ? (
            <div className="flex flex-col items-center gap-2">
              <div
                ref={freeStageRef}
                className="relative mx-auto inline-block max-h-[45vh] overflow-hidden rounded-lg border bg-black/80 select-none touch-none"
                onPointerMove={moveFreeDrag}
                onPointerUp={endFreeDrag}
                onPointerCancel={endFreeDrag}
              >
                {objectUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={objectUrl}
                    alt="Free crop preview"
                    draggable={false}
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      if (img.naturalWidth && img.naturalHeight) {
                        setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
                      }
                    }}
                    className="block max-h-[45vh] max-w-full object-contain pointer-events-none"
                  />
                )}
                {/* Interactive free-form crop box */}
                <div
                  className="absolute border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.55)] cursor-move"
                  style={{
                    left: `${freeRect.x}%`,
                    top: `${freeRect.y}%`,
                    width: `${freeRect.w}%`,
                    height: `${freeRect.h}%`,
                  }}
                  onPointerDown={(e) => startFreeDrag("move", e)}
                >
                  {(["nw", "ne", "sw", "se", "n", "s", "e", "w"] as HandleKind[]).map((h) => {
                    const pos =
                      h === "nw"
                        ? "-top-1.5 -left-1.5 cursor-nwse-resize"
                        : h === "ne"
                          ? "-top-1.5 -right-1.5 cursor-nesw-resize"
                          : h === "sw"
                            ? "-bottom-1.5 -left-1.5 cursor-nesw-resize"
                            : h === "se"
                              ? "-bottom-1.5 -right-1.5 cursor-nwse-resize"
                              : h === "n"
                                ? "-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize"
                                : h === "s"
                                  ? "-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize"
                                  : h === "w"
                                    ? "top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize"
                                    : "top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize";
                    return (
                      <div
                        key={h}
                        onPointerDown={(e) => startFreeDrag(h, e)}
                        className={`absolute size-3 rounded-full border border-black/50 bg-white shadow ${pos}`}
                      />
                    );
                  })}
                </div>
              </div>
              <div className="flex w-full items-center justify-between text-xs text-muted-foreground">
                <span>
                  Drag edges or corners freely — {Math.round((freeRect.w / 100) * naturalSize.w)} ×{" "}
                  {Math.round((freeRect.h / 100) * naturalSize.h)} px
                </span>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => setFreeRect({ x: 0, y: 0, w: 100, h: 100 })}
                >
                  Full image
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div
                className="relative mx-auto flex max-h-[45vh] w-full items-center justify-center overflow-hidden rounded-lg border bg-muted/60 select-none cursor-grab active:cursor-grabbing"
                style={{ aspectRatio: String(targetRatio) }}
                onPointerDown={(e) => {
                  setDragging(true);
                  dragStartRef.current = {
                    mx: e.clientX,
                    my: e.clientY,
                    ox: offset.x,
                    oy: offset.y,
                  };
                }}
                onPointerMove={(e) => {
                  if (!dragging || !dragStartRef.current) return;
                  const dx = ((e.clientX - dragStartRef.current.mx) / 300) * 100;
                  const dy = ((e.clientY - dragStartRef.current.my) / 300) * 100;
                  setOffset({
                    x: Math.max(-50, Math.min(50, dragStartRef.current.ox + dx)),
                    y: Math.max(-50, Math.min(50, dragStartRef.current.oy + dy)),
                  });
                }}
                onPointerUp={() => {
                  setDragging(false);
                  dragStartRef.current = null;
                }}
                onPointerLeave={() => {
                  setDragging(false);
                  dragStartRef.current = null;
                }}
              >
                {objectUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={objectUrl}
                    alt="Crop preview"
                    draggable={false}
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      if (img.naturalWidth && img.naturalHeight) {
                        setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
                      }
                    }}
                    className={
                      fitMode === "cover"
                        ? "pointer-events-none h-full w-full object-cover"
                        : "pointer-events-none h-full w-full object-contain"
                    }
                    style={{
                      transform: `translate(${offset.x}%, ${offset.y}%) scale(${zoom})`,
                    }}
                  />
                )}
              </div>

              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="shrink-0">Zoom ({zoom.toFixed(1)}×)</span>
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.1"
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => {
                    setZoom(1);
                    setOffset({ x: 0, y: 0 });
                  }}
                >
                  Reset
                </Button>
              </div>
            </>
          )}
        </div>

        <canvas ref={canvasRef} className="hidden" />

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" disabled={submitting} onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={submitting}
            onClick={() => void handleConfirm(true)}
          >
            Upload original
          </Button>
          <Button type="button" disabled={submitting} onClick={() => void handleConfirm(false)}>
            {submitting && <Loader2 className="mr-1.5 size-4 animate-spin" />}
            Crop &amp; upload
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
