"use client";

import { useState, useTransition } from "react";
import { FileText, Files, Loader2, Sparkles } from "lucide-react";
import { createOffer } from "@/lib/actions/offers";
import { templates, type TemplateId } from "@/lib/offers/model";

const icons: Record<TemplateId, typeof FileText> = { litet: FileText, stort: Files, tom: Sparkles };

// Välj mall för en ny offert. Allt går att lägga till eller ta bort efteråt.
export function NewOfferPicker({ inquiryId, inquiryName }: { inquiryId?: string; inquiryName?: string }) {
  const [pending, start] = useTransition();
  const [chosen, setChosen] = useState<TemplateId | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      {inquiryName && <p className="mb-4 text-sm text-fg-muted">Kunduppgifterna fylls i från förfrågan från {inquiryName}.</p>}
      <div className="grid gap-3 md:grid-cols-3">
        {(Object.keys(templates) as TemplateId[]).map((id) => {
          const Icon = icons[id];
          return (
            <button
              key={id}
              type="button"
              disabled={pending}
              onClick={() => {
                setChosen(id);
                setError(null);
                start(async () => {
                  const r = await createOffer(id, inquiryId);
                  if (r?.error) setError(r.error);
                });
              }}
              className="group flex flex-col items-start rounded-3xl bg-surface p-6 text-left shadow-card ring-1 ring-line transition-all hover:-translate-y-0.5 hover:shadow-raised disabled:opacity-60"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pine-100 text-pine-800">
                {pending && chosen === id ? <Loader2 size={20} className="animate-spin" /> : <Icon size={20} />}
              </span>
              <span className="mt-4 font-display text-lg font-semibold text-fg">{templates[id].label}</span>
              <span className="mt-1 text-sm leading-relaxed text-fg-muted">{templates[id].text}</span>
            </button>
          );
        })}
      </div>
      {error && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">{error}</p>}
    </div>
  );
}
