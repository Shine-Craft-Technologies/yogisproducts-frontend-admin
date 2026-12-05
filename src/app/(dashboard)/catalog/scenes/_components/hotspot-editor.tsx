"use client";

import { useRef, useState } from "react";
import { Check, ChevronsUpDown, MapPin, Plus, Search, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { ProductSummary } from "@/types/catalog";

function ProductSearchSelect({
  products,
  value,
  onChange,
}: {
  products: ProductSummary[];
  value: string;
  onChange: (productId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = products.find((p) => p.id === value);
  const q = query.trim().toLowerCase();
  const filtered = q
    ? products.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q),
      )
    : products;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="flex-1 justify-between font-normal"
        >
          <span className="truncate">
            {selected ? selected.title : "Select product…"}
          </span>
          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start">
        <div className="flex items-center border-b px-3 py-2">
          <Search className="mr-2 size-4 shrink-0 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or SKU…"
            className="h-8 border-0 p-0 shadow-none focus-visible:ring-0"
          />
        </div>
        <div className="max-h-60 overflow-y-auto p-1">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No products match &ldquo;{query}&rdquo;.
            </p>
          ) : (
            filtered.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onChange(p.id);
                  setOpen(false);
                  setQuery("");
                }}
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
              >
                <Check
                  className={cn(
                    "size-4 shrink-0",
                    p.id === value ? "opacity-100" : "opacity-0",
                  )}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{p.title}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {p.sku} · ₹{Number(p.basePrice).toLocaleString("en-IN")}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export interface HotspotRow {
  productId: string;
  xPct: string;
  yPct: string;
}

function clampPct(n: number) {
  return Math.max(0, Math.min(100, n));
}

/**
 * Editor for a scene's hotspots. When the scene has an image, hotspots are
 * placed by clicking/dragging directly on it (x/y % is derived from the
 * click position, never typed in) — falls back to numeric x/y inputs only
 * when there's no image yet to click on (e.g. mid-creation, before the
 * image URL/upload is filled in).
 */
export function HotspotEditor({
  rows,
  onChange,
  products,
  imageUrl,
}: {
  rows: HotspotRow[];
  onChange: (rows: HotspotRow[]) => void;
  products: ProductSummary[];
  imageUrl?: string;
}) {
  const imageRef = useRef<HTMLDivElement>(null);
  const [placingIndex, setPlacingIndex] = useState<number | null>(null);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);

  function update(index: number, patch: Partial<HotspotRow>) {
    onChange(rows.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  function remove(index: number) {
    onChange(rows.filter((_, i) => i !== index));
    if (placingIndex === index) setPlacingIndex(null);
  }

  function add() {
    const nextIndex = rows.length;
    onChange([...rows, { productId: "", xPct: "50", yPct: "50" }]);
    setPlacingIndex(nextIndex);
  }

  function pctFromPointer(clientX: number, clientY: number) {
    const rect = imageRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return {
      x: clampPct(((clientX - rect.left) / rect.width) * 100),
      y: clampPct(((clientY - rect.top) / rect.height) * 100),
    };
  }

  function handleImageClick(e: React.MouseEvent) {
    if (placingIndex === null) return;
    const pt = pctFromPointer(e.clientX, e.clientY);
    if (!pt) return;
    update(placingIndex, { xPct: pt.x.toFixed(1), yPct: pt.y.toFixed(1) });
    setPlacingIndex(null);
  }

  function handlePinPointerDown(index: number, e: React.PointerEvent) {
    e.stopPropagation();
    e.preventDefault();
    setDraggingIndex(index);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }

  function handlePinPointerMove(index: number, e: React.PointerEvent) {
    if (draggingIndex !== index) return;
    const pt = pctFromPointer(e.clientX, e.clientY);
    if (!pt) return;
    update(index, { xPct: pt.x.toFixed(1), yPct: pt.y.toFixed(1) });
  }

  function handlePinPointerUp() {
    setDraggingIndex(null);
  }

  return (
    <div className="flex flex-col gap-3">
      {imageUrl ? (
        <div className="flex flex-col gap-1.5">
          <div
            ref={imageRef}
            onClick={handleImageClick}
            className={cn(
              "relative mx-auto w-fit max-w-full overflow-hidden rounded-lg border bg-muted select-none",
              placingIndex !== null ? "cursor-crosshair" : "cursor-default",
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary external/S3 URLs */}
            <img
              src={imageUrl}
              alt=""
              className="pointer-events-none block max-h-[65vh] w-auto max-w-full"
              draggable={false}
            />
            {rows.map((row, i) => {
              const x = Number(row.xPct);
              const y = Number(row.yPct);
              if (Number.isNaN(x) || Number.isNaN(y)) return null;
              const product = products.find((p) => p.id === row.productId);
              return (
                <button
                  key={i}
                  type="button"
                  onPointerDown={(e) => handlePinPointerDown(i, e)}
                  onPointerMove={(e) => handlePinPointerMove(i, e)}
                  onPointerUp={handlePinPointerUp}
                  className={cn(
                    "absolute flex -translate-x-1/2 -translate-y-full cursor-grab items-center gap-1 rounded-full border-2 border-white bg-amber-500 px-1.5 py-0.5 text-xs font-semibold text-white shadow-md active:cursor-grabbing",
                    draggingIndex === i && "z-10 scale-110",
                  )}
                  style={{ left: `${x}%`, top: `${y}%` }}
                  title={product?.title ?? "Unassigned hotspot"}
                >
                  <MapPin className="size-3" />
                  {i + 1}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            {placingIndex !== null
              ? "Click on the image to place hotspot " + (placingIndex + 1) + "."
              : "Drag a pin to reposition it, or use \"Add hotspot\" to place a new one."}
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Add a scene image above first — hotspots are placed by clicking directly on it.
        </p>
      )}

      <div className="flex flex-col gap-2">
        {rows.map((row, i) => (
          <div key={i} className="flex items-center gap-2">
            <Badge variant="outline" className="shrink-0">
              {i + 1}
            </Badge>
            <ProductSearchSelect
              products={products}
              value={row.productId}
              onChange={(v) => update(i, { productId: v })}
            />
            {imageUrl ? (
              <>
                <span className="w-20 shrink-0 text-center text-xs text-muted-foreground">
                  {Number(row.xPct).toFixed(0)}%, {Number(row.yPct).toFixed(0)}%
                </span>
                <Button
                  type="button"
                  variant={placingIndex === i ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPlacingIndex(placingIndex === i ? null : i)}
                >
                  <MapPin data-icon="inline-start" />
                  {placingIndex === i ? "Click image…" : "Reposition"}
                </Button>
              </>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => remove(i)}
              aria-label="Remove hotspot"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
      </div>
      <Button type="button" variant="outline" size="sm" onClick={add} className="w-fit">
        <Plus data-icon="inline-start" />
        Add hotspot
      </Button>
    </div>
  );
}
