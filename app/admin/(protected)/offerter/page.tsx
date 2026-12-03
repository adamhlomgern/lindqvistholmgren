import Link from "next/link";
import { AlertTriangle, Plus } from "lucide-react";
import { getOffers } from "@/lib/offers/data";
import { isExpired, money, offerStatusLabels, offerStatusTone, offerTotals } from "@/lib/offers/model";

export default async function AdminOffersPage() {
  const { offers, error } = await getOffers();
  const open = offers.filter((o) => o.status === "skickad" || o.status === "visad");
  const won = offers.filter((o) => o.status === "godkand");
  const sum = (list: typeof offers) => list.reduce((s, o) => s + offerTotals(o.sections, o.acceptedOptions ?? []).oneTime, 0);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-fg">Offerter</h1>
          <p className="mt-1 text-sm text-fg-muted">Bygg offerten fritt av block. Skicka som länk, PDF eller båda – kunden kan godkänna digitalt.</p>
        </div>
        <Link href="/admin/offerter/ny" className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover">
          <Plus size={16} strokeWidth={2.5} />
          Ny offert
        </Link>
      </div>

      {error && (
        <p className="mt-6 flex items-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <AlertTriangle size={16} />
          {error}
        </p>
      )}

      <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Ute hos kund", String(open.length), money(sum(open))],
          ["Godkända", String(won.length), money(sum(won))],
          ["Öppnade, ej besvarade", String(offers.filter((o) => o.status === "visad").length), "Bra läge att ringa"],
          ["Utkast", String(offers.filter((o) => o.status === "utkast").length), ""],
        ].map(([label, value, hint]) => (
          <div key={label} className="rounded-2xl bg-surface p-4 shadow-card ring-1 ring-line">
            <dt className="text-xs text-fg-muted">{label}</dt>
            <dd className="mt-1 font-display text-2xl font-semibold text-fg">{value}</dd>
            {hint && <dd className="text-xs text-fg-subtle">{hint}</dd>}
          </div>
        ))}
      </dl>

      <div className="mt-6 overflow-x-auto rounded-2xl bg-surface shadow-card ring-1 ring-line">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-label text-fg-subtle">
              <th className="px-4 py-3 font-semibold">Offert</th>
              <th className="px-4 py-3 font-semibold">Kund</th>
              <th className="px-4 py-3 text-right font-semibold">Summa</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Ändrad</th>
            </tr>
          </thead>
          <tbody>
            {offers.map((o) => {
              const t = offerTotals(o.sections, o.acceptedOptions ?? []);
              return (
                <tr key={o.id} className="border-b border-line last:border-0 hover:bg-fg/[0.02]">
                  <td className="px-4 py-3">
                    <Link href={`/admin/offerter/${o.id}`} className="font-medium text-fg hover:underline">
                      {o.title}
                    </Link>
                    <p className="text-xs text-fg-muted">{o.number}</p>
                  </td>
                  <td className="px-4 py-3 text-fg-muted">{o.customerCompany || o.customerName || "–"}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-fg">
                    {money(t.oneTime)}
                    {t.monthly ? <span className="block text-xs text-fg-muted">+ {money(t.monthly)}/mån</span> : null}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${offerStatusTone[o.status]}`}>{offerStatusLabels[o.status]}</span>
                    {isExpired(o) && <span className="ml-1.5 text-xs text-amber-700">Utgången</span>}
                  </td>
                  <td className="px-4 py-3 text-fg-muted">{new Date(o.updatedAt).toLocaleDateString("sv-SE", { day: "numeric", month: "short" })}</td>
                </tr>
              );
            })}
            {offers.length === 0 && !error && (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-fg-muted">
                  Inga offerter ännu.{" "}
                  <Link href="/admin/offerter/ny" className="text-primary hover:underline">
                    Skapa den första
                  </Link>
                  .
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
