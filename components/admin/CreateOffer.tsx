"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { createOffer } from "@/lib/actions/offers";

// Skapar en tom offert direkt och skickar vidare till editorn.
// Ingen mall att välja: allt byggs fritt med block där inne.
export function CreateOffer({ inquiryId }: { inquiryId?: string }) {
  const started = useRef(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    createOffer(inquiryId).then((r) => r?.error && setError(r.error));
  }, [inquiryId]);
  if (error)
    return (
      <div className="rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-900 ring-1 ring-amber-200">
        <p>{error}</p>
        <Link href="/admin/offerter" className="mt-2 inline-block font-medium underline underline-offset-4">
          Tillbaka till offerter
        </Link>
      </div>
    );
  return (
    <p className="flex items-center gap-2 py-16 text-sm text-fg-muted">
      <Loader2 size={16} className="animate-spin" />
      Skapar offerten…
    </p>
  );
}
