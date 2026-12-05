"use client";

import { ChevronDown, ChevronUp, HelpCircle, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ProductFaq } from "@/types/catalog";

interface FaqListEditorProps {
  faqs: ProductFaq[];
  onChange: (faqs: ProductFaq[]) => void;
}

export function FaqListEditor({ faqs, onChange }: FaqListEditorProps) {
  function updateFaq(index: number, patch: Partial<ProductFaq>) {
    onChange(
      faqs.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  }

  function removeFaq(index: number) {
    onChange(faqs.filter((_, i) => i !== index));
  }

  function addFaq() {
    onChange([...faqs, { question: "", answer: "" }]);
  }

  function moveUp(index: number) {
    if (index <= 0) return;
    const next = [...faqs];
    const temp = next[index - 1];
    next[index - 1] = next[index];
    next[index] = temp;
    onChange(next);
  }

  function moveDown(index: number) {
    if (index >= faqs.length - 1) return;
    const next = [...faqs];
    const temp = next[index + 1];
    next[index + 1] = next[index];
    next[index] = temp;
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-3">
      {faqs.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-6 text-center">
          <HelpCircle className="mx-auto size-8 text-muted-foreground/60 mb-2" />
          <p className="text-sm font-medium text-foreground">No FAQs added yet</p>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Provide answers to common customer questions like material care, usage instructions, or packaging details.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addFaq}
            className="mt-4"
          >
            <Plus className="size-4 mr-1.5" />
            Add First FAQ
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className="rounded-lg border border-border bg-card p-3 shadow-xs transition-colors"
            >
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/60">
                <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Question #{index + 1}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={index === 0}
                    onClick={() => moveUp(index)}
                    title="Move up"
                    aria-label="Move up"
                  >
                    <ChevronUp className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={index === faqs.length - 1}
                    onClick={() => moveDown(index)}
                    title="Move down"
                    aria-label="Move down"
                  >
                    <ChevronDown className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => removeFaq(index)}
                    title="Delete question"
                    aria-label="Delete question"
                    className="text-destructive/80 hover:text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label className="text-xs font-medium text-foreground block mb-1">
                    Question
                  </label>
                  <Input
                    placeholder="e.g. How do I cleanse and care for this bowl?"
                    value={faq.question}
                    onChange={(e) => updateFaq(index, { question: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-foreground block mb-1">
                    Answer
                  </label>
                  <Textarea
                    rows={2}
                    placeholder="e.g. Wipe with a dry cloth after use. Avoid using harsh chemicals..."
                    value={faq.answer}
                    onChange={(e) => updateFaq(index, { answer: e.target.value })}
                  />
                </div>
              </div>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addFaq}
            className="w-fit"
          >
            <Plus className="size-4 mr-1.5" />
            Add Another FAQ
          </Button>
        </div>
      )}
    </div>
  );
}
