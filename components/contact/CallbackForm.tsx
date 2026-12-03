"use client";

import { FormEvent, useState } from "react";
import { Check, Loader2, Phone } from "lucide-react";
import { trackConversion } from "@/lib/analytics";
import { contactInfo } from "@/lib/data/site-info";

const days = ["Idag", "I morgon", "Den här veckan"] as const;
const times = ["Förmiddag", "Eftermiddag", "Spelar ingen roll"] as const;

const input =
  "h-11 w-full rounded-xl bg-surface px-3.5 text-sm text-fg ring-1 ring-inset ring-line-strong placeholder:text-fg-subtle focus:outline-none focus:ring-2 focus:ring-primary";

function Pills<T extends string>({ options, value, onChange, label }: { options: readonly T[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          onClick={() => onChange(o)}
          className={`rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors ${
            value === o ? "bg-fg text-canvas" : "bg-surface text-fg-muted ring-1 ring-inset ring-line hover:text-fg"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

// "Bli uppringd": för den som hellre pratar än skriver. Vi får en notis
// direkt (app/api/ring-upp).
export function CallbackForm({ source = "ring-upp" }: { source?: string }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [day, setDay] = useState<(typeof days)[number]>("Idag");
  const [time, setTime] = useState<(typeof times)[number]>("Spelar ingen roll");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setState("sending");
    setError(null);
    try {
      const response = await fetch("/api/ring-upp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, day, time, website, page: window.location.pathname }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Något gick fel.");
      trackConversion({ name: "inquiry_submit", mode: "quick" });
      trackConversion({ name: "cta_click", location: source });
      setState("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Något gick fel.");
      setState("idle");
    }
  }

  if (state === "done")
    return (
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pine-100 text-pine-800">
          <Check size={18} strokeWidth={2.5} />
        </span>
        <div>
          <p className="font-medium text-fg">Tack {name.split(" ")[0]}! Vi ringer {day.toLowerCase()}.</p>
          <p className="mt-0.5 text-sm text-fg-muted">Vi ringer från {contactInfo.whatsapp}.</p>
        </div>
      </div>
    );

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" aria-hidden />
      <div className="grid gap-2 sm:grid-cols-2">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ert namn" autoComplete="name" aria-label="Ert namn" className={input} />
        <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Telefonnummer" type="tel" autoComplete="tel" aria-label="Telefonnummer" className={input} />
      </div>
      <Pills label="Vilken dag" options={days} value={day} onChange={setDay} />
      <Pills label="Vilken tid" options={times} value={time} onChange={setTime} />
      <button
        type="submit"
        disabled={state === "sending"}
        className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-[15px] font-medium text-on-primary transition-colors hover:bg-primary-hover disabled:opacity-70"
      >
        {state === "sending" ? <Loader2 size={16} className="animate-spin" /> : <Phone size={16} />}
        Ring upp mig
      </button>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <p className="text-xs text-fg-subtle">15 minuter, helt utan krav. Vi berättar hur vi skulle lägga upp det och vad som påverkar priset.</p>
    </form>
  );
}
