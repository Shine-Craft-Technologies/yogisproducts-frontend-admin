"use client";

import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AttributeSchemaField } from "@/types/catalog";

const TYPES: AttributeSchemaField["type"][] = ["text", "number", "boolean", "select"];

/** Editor for category-defined product detail fields (key/label/type/unit/options). */
export function AttributeSchemaEditor({
  fields,
  onChange,
}: {
  fields: AttributeSchemaField[];
  onChange: (fields: AttributeSchemaField[]) => void;
}) {
  function update(index: number, patch: Partial<AttributeSchemaField>) {
    onChange(fields.map((f, i) => (i === index ? { ...f, ...patch } : f)));
  }

  function remove(index: number) {
    onChange(fields.filter((_, i) => i !== index));
  }

  function add() {
    onChange([...fields, { key: "", label: "", type: "text" }]);
  }

  return (
    <div className="flex flex-col gap-2">
      {fields.map((field, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-lg border p-2">
          <div className="flex items-center gap-2">
            <Input
              placeholder="Field key"
              value={field.key}
              onChange={(e) => update(i, { key: e.target.value })}
              className="w-1/4"
            />
            <Input
              placeholder="Storefront label"
              value={field.label}
              onChange={(e) => update(i, { label: e.target.value })}
              className="flex-1"
            />
            <Select
              value={field.type}
              onValueChange={(v) => update(i, { type: v as AttributeSchemaField["type"] })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => remove(i)}
              aria-label="Remove field"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Input
              placeholder="unit (optional)"
              value={field.unit ?? ""}
              onChange={(e) => update(i, { unit: e.target.value || undefined })}
              className="w-1/3"
            />
            {field.type === "select" && (
              <Input
                placeholder="options, comma separated"
                value={field.options?.join(", ") ?? ""}
                onChange={(e) =>
                  update(i, {
                    options: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="flex-1"
              />
            )}
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={add} className="w-fit">
        <Plus data-icon="inline-start" />
        Add product detail field
      </Button>
    </div>
  );
}
