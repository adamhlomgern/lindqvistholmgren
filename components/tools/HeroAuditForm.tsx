"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Gauge } from "lucide-react";
import { trackConversion } from "@/lib/analytics";

// Hemsidekollen direkt i heron: skriver man in en adress hamnar man på
// /verktyg där kollen startar av sig själv (SiteAudit läser ?kolla=).
export function HeroAuditForm() {
  const router = useRouter();
  const [url, setUrl] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!url.trim()) return;
    trackConversion({ name: "cta_click", location: "hero-hemsidekollen" });
    router.push(`/verktyg?kolla=${encodeURIComponent(url.trim())}#hemsidekollen`);
  }

  return (
    <form onSubmit={submit} className="max-w-xl">
      <label htmlFor="hero-audit" className="flex items-center gap-2 text-sm font-medium text-fg">
        <Gauge size={15} className="text-pine-700" />
        Har ni redan en hemsida? Se hur bra den är, gratis.
      </label>
      <div className="mt-2 flex items-center gap-1.5 rounded-full bg-surface p-1.5 shadow-card ring-1 ring-line-strong focus-within:ring-2 focus-within:ring-primary">
        <input
          id="hero-audit"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="ertforetag.se"
          inputMode="url"
          autoComplete="url"
          className="h-10 min-w-0 flex-1 bg-transparent pl-4 text-[15px] text-fg placeholder:text-fg-subtle focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-fg px-4 text-sm font-medium text-canvas transition-opacity hover:opacity-90"
        >
          Testa
          <ArrowRight size={15} />
        </button>
      </div>
    </form>
  );
}
