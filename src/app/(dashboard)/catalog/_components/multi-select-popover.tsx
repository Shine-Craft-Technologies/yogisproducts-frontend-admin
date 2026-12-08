"use client";

import { useCallback, useState } from "react";
import { ChevronsUpDown } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface MultiSelectOption {
  value: string;
  label: string;
  sublabel?: string;
}

/** Generic checkbox multi-select in a popover — used for category/product pickers. */
export function MultiSelectPopover({
  options,
  selected,
  onChange,
  placeholder = "Select…",
  searchPlaceholder = "Search…",
  disabled,
  closeOnSelect,
  className,
}: {
  options: MultiSelectOption[];
  selected: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  closeOnSelect?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = options.filter(
    (o) =>
      o.label.toLowerCase().includes(query.toLowerCase()) ||
      o.sublabel?.toLowerCase().includes(query.toLowerCase()),
  );

  function toggle(value: string) {
    if (selected.includes(value)) {
      onChange(selected.filter((v) => v !== value));
    } else {
      onChange([...selected, value]);
    }
    if (closeOnSelect) {
      setOpen(false);
    }
  }

  const selectedOptions = options.filter((o) => selected.includes(o.value));

  const scrollContainerCallbackRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.stopPropagation();
      const canScrollDown = e.deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight;
      const canScrollUp = e.deltaY < 0 && el.scrollTop > 0;
      if (canScrollDown || canScrollUp) {
        el.scrollTop += e.deltaY;
        e.preventDefault();
      }
    };
    el.addEventListener("wheel", handleWheel, { passive: false });
  }, []);

  return (
    <Popover open={open} onOpenChange={setOpen} modal={true}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn("h-auto min-h-8 w-full justify-between font-normal", className)}
        >
          <div className="flex flex-1 flex-wrap gap-1 py-0.5 text-left">
            {selectedOptions.length === 0 && (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
            {selectedOptions.map((o) => (
              <Badge key={o.value} variant="secondary">
                {o.label}
              </Badge>
            ))}
          </div>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start">
        <div className="border-b p-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-8"
          />
        </div>
        <div
          ref={scrollContainerCallbackRef}
          onWheel={(e) => {
            e.stopPropagation();
            const el = e.currentTarget;
            const canScrollDown = e.deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight;
            const canScrollUp = e.deltaY < 0 && el.scrollTop > 0;
            if (canScrollDown || canScrollUp) {
              el.scrollTop += e.deltaY;
              e.preventDefault();
            }
          }}
          className="max-h-64 overflow-y-auto p-1 overscroll-contain"
        >
          {filtered.length === 0 && (
            <p className="p-2 text-sm text-muted-foreground">No results.</p>
          )}
          {filtered.map((o) => (
            <label
              key={o.value}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted"
            >
              <Checkbox
                checked={selected.includes(o.value)}
                onCheckedChange={() => toggle(o.value)}
              />
              <span className="flex-1 truncate">{o.label}</span>
              {o.sublabel && (
                <span className="text-xs text-muted-foreground">{o.sublabel}</span>
              )}
            </label>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
