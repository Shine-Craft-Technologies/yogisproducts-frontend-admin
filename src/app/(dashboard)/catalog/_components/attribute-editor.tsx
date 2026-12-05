"use client";

import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AttributeSchemaField, AttributeValue } from "@/types/catalog";

export interface AttributeRow {
  key: string;
  value: string;
}

/** Simple key-value editor for a product's flexible `attributes` bag. */
export function AttributeEditor({
  rows,
  onChange,
  keyPlaceholder = "Custom field key",
  valuePlaceholder = "Value",
  addLabel = "Add custom detail",
  removeLabel = "Remove custom detail",
}: {
  rows: AttributeRow[];
  onChange: (rows: AttributeRow[]) => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
  addLabel?: string;
  removeLabel?: string;
}) {
  function update(index: number, patch: Partial<AttributeRow>) {
    onChange(rows.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  function remove(index: number) {
    onChange(rows.filter((_, i) => i !== index));
  }

  function add() {
    onChange([...rows, { key: "", value: "" }]);
  }

  return (
    <div className="flex flex-col gap-2">
      {rows.map((row, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input
            placeholder={keyPlaceholder}
            value={row.key}
            onChange={(e) => update(i, { key: e.target.value })}
            className="w-1/3"
          />
          <Input
            placeholder={valuePlaceholder}
            value={row.value}
            onChange={(e) => update(i, { value: e.target.value })}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => remove(i)}
            aria-label={removeLabel}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={add} className="w-fit">
        <Plus data-icon="inline-start" />
        {addLabel}
      </Button>
    </div>
  );
}

/** Renders category-defined product detail fields and preserves custom values. */
export function ProductDetailsEditor({
  categoryName,
  schema,
  rows,
  onChange,
}: {
  categoryName?: string;
  schema: AttributeSchemaField[];
  rows: AttributeRow[];
  onChange: (rows: AttributeRow[]) => void;
}) {
  const validSchema = schema.filter(
    (field): field is AttributeSchemaField =>
      !!field &&
      typeof field === "object" &&
      typeof field.key === "string" &&
      field.key.trim().length > 0 &&
      ["text", "number", "boolean", "select"].includes(field.type),
  );
  const schemaKeys = new Set(validSchema.map((field) => field.key));
  const customRows = rows.filter((row) => !schemaKeys.has(row.key));

  return (
    <div className="flex flex-col gap-5">
      {validSchema.length > 0 ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            These fields are defined for {categoryName ? <strong className="font-medium text-foreground">{categoryName}</strong> : "the primary category"} and appear in the product details shown to shoppers.
          </p>
          {validSchema.map((field, index) => {
            const row = rows.find((entry) => entry.key === field.key);
            const value = row?.value ?? "";
            const label = field.label?.trim() || field.key;
            const updateValue = (next: string | boolean) => {
              const nextRows = rows.filter((entry) => entry.key !== field.key);
              if (next !== "") nextRows.push({ key: field.key, value: String(next) });
              onChange(nextRows);
            };

            if (field.type === "boolean") {
              return (
                <div key={field.key} className="flex items-center justify-between gap-4 rounded-md border p-3">
                  <div>
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground">Optional</p>
                  </div>
                  <Switch checked={row ? value === "true" : false} onCheckedChange={updateValue} aria-label={label} />
                </div>
              );
            }

            return (
              <div key={field.key} className="flex flex-col gap-1.5">
                <label htmlFor={`product-detail-${index}`} className="text-sm font-medium">{label}</label>
                {field.type === "select" ? (
                  <Select value={value || "__unset__"} onValueChange={(next) => updateValue(next === "__unset__" ? "" : next)}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder={`Select ${label.toLowerCase()}`} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__unset__">Not set</SelectItem>
                      {(field.options ?? []).map((option) => (
                        <SelectItem key={option} value={option}>{option}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    id={`product-detail-${index}`}
                    type={field.type === "number" ? "number" : "text"}
                    step={field.type === "number" ? "any" : undefined}
                    value={value}
                    placeholder={`Enter ${label.toLowerCase()}`}
                    onChange={(event) => updateValue(event.target.value)}
                  />
                )}
                {field.unit && <p className="text-xs text-muted-foreground">Unit: {field.unit}</p>}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {categoryName
            ? `No product detail fields are defined for ${categoryName}. Add fields in Catalog → Categories to make them available here.`
            : "Choose a primary category to see its product detail fields here."}
        </p>
      )}

      <div className="border-t pt-4">
        <p className="mb-2 text-sm font-medium">Additional custom details (optional)</p>
        <AttributeEditor
          rows={customRows}
          onChange={(nextCustomRows) => {
            onChange([...rows.filter((row) => schemaKeys.has(row.key)), ...nextCustomRows]);
          }}
        />
      </div>
    </div>
  );
}

/** "3" -> 3, "true"/"false" -> boolean, else left as string. */
export function parseAttributeValue(raw: string): AttributeValue {
  if (raw === "true") return true;
  if (raw === "false") return false;
  if (raw.trim() !== "" && !Number.isNaN(Number(raw))) return Number(raw);
  return raw;
}

export function attributesToRows(attrs: Record<string, AttributeValue> | null | undefined): AttributeRow[] {
  if (!attrs) return [];
  return Object.entries(attrs).map(([key, value]) => ({ key, value: String(value) }));
}

export function rowsToAttributes(rows: AttributeRow[]): Record<string, AttributeValue> {
  const out: Record<string, AttributeValue> = {};
  for (const row of rows) {
    const key = row.key.trim();
    if (!key) continue;
    out[key] = parseAttributeValue(row.value);
  }
  return out;
}
