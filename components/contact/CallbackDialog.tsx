"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Phone, X } from "lucide-react";
import { CallbackForm } from "@/components/contact/CallbackForm";
import { trackConversion } from "@/lib/analytics";

// Knapp som öppnar "Bli uppringd" i en dialog.
export function CallbackButton({ className = "", location = "ring-upp-knapp", children }: { className?: string; location?: string; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          trackConversion({ name: "cta_click", location });
          setOpen(true);
        }}
        className={className}
      >
        {children ?? (
          <>
            <Phone size={16} strokeWidth={2.25} />
            Bli uppringd
          </>
        )}
      </button>
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[110] flex items-end justify-center bg-ink-950/40 p-3 backdrop-blur-sm sm:items-center" onClick={() => setOpen(false)}>
            <div role="dialog" aria-modal="true" aria-label="Bli uppringd" className="tone-light w-full max-w-md rounded-3xl bg-surface p-6 shadow-pop sm:p-7" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-display text-xl font-semibold tracking-[-0.015em] text-fg">Hellre prata? Vi ringer upp.</p>
                  <p className="mt-1 text-sm text-fg-muted">Lämna nummer och när det passar, så hör Ada eller Malin av sig.</p>
                </div>
                <button type="button" onClick={() => setOpen(false)} aria-label="Stäng" className="rounded-full p-1.5 text-fg-muted hover:bg-fg/5 hover:text-fg">
                  <X size={18} />
                </button>
              </div>
              <div className="mt-5">
                <CallbackForm source={`${location}-skickad`} />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
