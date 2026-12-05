"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import {
  AttributeEditor,
  attributesToRows,
  rowsToAttributes,
  type AttributeRow,
} from "../../_components/attribute-editor";
import { ImageUploadInput } from "../../_components/image-upload-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { ProductVariantInput } from "@/types/catalog";

function VariantAttributeField({
  attributes,
  onChange,
}: {
  attributes: ProductVariantInput["attributes"];
  onChange: (next: ProductVariantInput["attributes"]) => void;
}) {
  const [rows, setRows] = useState<AttributeRow[]>(() => attributesToRows(attributes));

  return (
    <AttributeEditor
      rows={rows}
      onChange={(nextRows) => {
        setRows(nextRows);
        onChange(rowsToAttributes(nextRows));
      }}
      keyPlaceholder="Attribute name"
      valuePlaceholder="Attribute value"
      addLabel="Add variant attribute"
      removeLabel="Remove variant attribute"
    />
  );
}

export function ProductVariantsEditor({
  variants,
  onChange,
}: {
  variants: ProductVariantInput[];
  onChange: (variants: ProductVariantInput[]) => void;
}) {
  function update(index: number, patch: Partial<ProductVariantInput>) {
    onChange(variants.map((variant, i) => (i === index ? { ...variant, ...patch } : variant)));
  }

  function remove(index: number) {
    onChange(variants.filter((_, i) => i !== index));
  }

  function add() {
    onChange([
      ...variants,
      { label: "", priceDelta: 0, inStock: true, sortOrder: variants.length },
    ]);
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        These purchasable options appear on the storefront. Price changes are added to the base price.
      </p>
      {variants.map((variant, index) => (
        <section key={index} className="flex flex-col gap-3 rounded-lg border p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-medium">Option {index + 1}</h3>
              <Badge variant={variant.inStock === false ? "destructive" : "secondary"}>
                {variant.inStock === false ? "Out of stock" : "In stock"}
              </Badge>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => remove(index)}
              aria-label={`Remove option ${index + 1}`}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Option name <span aria-hidden="true" className="text-destructive">*</span>
              <Input
                value={variant.label}
                placeholder="e.g. Engraved Om"
                onChange={(event) => update(index, { label: event.target.value })}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Price adjustment
              <Input
                type="number"
                step="0.01"
                value={variant.priceDelta ?? ""}
                placeholder="0"
                onChange={(event) =>
                  update(index, {
                    priceDelta: event.target.value === "" ? undefined : Number(event.target.value),
                  })
                }
              />
            </label>
          </div>

          <div className="flex flex-col gap-1.5 text-sm font-medium">
            <span>
              Option image <span className="font-normal text-muted-foreground">(optional)</span>
            </span>
            <ImageUploadInput
              value={variant.image ?? ""}
              onChange={(url) => update(index, { image: url || undefined })}
              scope="product"
            />
          </div>

          <div className="flex items-center justify-between rounded-md bg-muted/30 px-3 py-2">
            <div>
              <p className="text-sm font-medium">Available to buy</p>
              <p className="text-xs text-muted-foreground">
                Turn off to show this option as out of stock.
              </p>
            </div>
            <Switch
              checked={variant.inStock ?? true}
              onCheckedChange={(inStock) => update(index, { inStock })}
              aria-label={`Option ${index + 1} available to buy`}
            />
          </div>

          <details className="border-t pt-3">
            <summary className="cursor-pointer text-sm font-medium">
              Variant attributes <span className="font-normal text-muted-foreground">(optional)</span>
            </summary>
            <div className="pt-3">
              <VariantAttributeField
                attributes={variant.attributes}
                onChange={(attributes) => update(index, { attributes })}
              />
            </div>
          </details>
        </section>
      ))}

      {variants.length === 0 && (
        <p className="rounded-md border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
          No options yet. Add an option when customers can choose a finish, size, or other variation.
        </p>
      )}

      <Button type="button" variant="outline" size="sm" onClick={add} className="w-fit">
        <Plus data-icon="inline-start" />
        Add option
      </Button>
    </div>
  );
}
