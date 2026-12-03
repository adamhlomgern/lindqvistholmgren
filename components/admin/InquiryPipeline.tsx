"use client";

import { useMemo, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import {
  AlarmClock,
  ArrowRight,
  BarChart3,
  CalendarClock,
  Check,
  Clock,
  Columns3,
  FileSignature,
  List,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Search,
  Send,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import type { Inquiry } from "@/lib/data/inquiries";
import {
  isOpen,
  kr,
  needsAction,
  owners,
  pipelineStats,
  pipelineStatuses,
  statusLabels,
  statusTone,
  today,
  type InquiryNote,
  type PipelineStatus,
} from "@/lib/inquiries/pipeline";
import { sourceLabel } from "@/lib/inquiries/sources";
import { projectBudgetLabels, projectCategoryLabels, projectTimelineLabels } from "@/lib/constants";
import { addInquiryNote, convertInquiryToCustomer, deleteInquiry, setInquiryStatus, updateInquiryDetails } from "@/lib/actions/inquiries";

type View = "tavla" | "lista" | "statistik";

const ago = (iso: string) => {
  const h = (Date.now() - new Date(iso).getTime()) / 3600000;
  if (h < 1) return "nyss";
  if (h < 24) return `${Math.floor(h)} h sedan`;
  const d = Math.floor(h / 24);
  return d === 1 ? "i går" : `${d} dagar sedan`;
};
const dateSv = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { day: "numeric", month: "short" });
const plusDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
};

function Linkified({ text }: { text: string }) {
  return text.split(/(https?:\/\/[^\s]+)/g).map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a key={i} href={part} target="_blank" rel="noreferrer" className="break-all text-primary underline underline-offset-2">
        {part}
      </a>
    ) : (
      part
    ),
  );
}

// Säljflödet: tavla per steg, lista med sök och statistik. Klick på en
// förfrågan öppnar kortet med kontakt, status, värde, påminnelse och
// anteckningar. Ändringar sparas direkt (optimistiskt).
export function InquiryPipeline({ inquiries: initial }: { inquiries: Inquiry[] }) {
  const [items, setItems] = useState(initial);
  const [view, setView] = useState<View>("tavla");
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const action = needsAction(items);
  const stats = useMemo(() => pipelineStats(items), [items]);
  const selected = items.find((i) => i.id === openId) ?? null;

  function patch(id: string, p: Partial<Inquiry>) {
    setItems((list) => list.map((i) => (i.id === id ? { ...i, ...p } : i)));
  }
  function run(fn: () => Promise<{ error?: string }>) {
    setError(null);
    start(async () => {
      const r = await fn();
      if (r?.error) setError(r.error);
    });
  }
  function move(i: Inquiry, status: PipelineStatus, lostReason?: string) {
    patch(i.id, {
      status,
      contactedAt: i.contactedAt ?? (status !== "ny" ? new Date().toISOString() : null),
      followUp: status === "vunnen" || status === "forlorad" ? null : i.followUp,
      lostReason: status === "forlorad" ? lostReason ?? null : null,
      notes: [...i.notes, { at: new Date().toISOString(), text: `Status: ${status}` }],
    });
    run(() => setInquiryStatus(i.id, status, lostReason));
  }

  const q = query.trim().toLowerCase();
  const filtered = items.filter((i) => !q || `${i.name} ${i.company} ${i.email} ${i.description}`.toLowerCase().includes(q));

  return (
    <div>
      {/* Nyckeltal */}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          { label: "Att kontakta", value: String(action.unanswered.length), hint: action.urgent.length ? `${action.urgent.length} snart över 24 h` : "Alla besvarade i tid", warn: action.urgent.length > 0 },
          { label: "Följ upp idag", value: String(action.overdue.length + action.reportLeads.length), hint: "Påminnelser och rapport-leads" },
          { label: "Öppet värde", value: kr(stats.openValue), hint: `${stats.open.length} öppna affärer` },
          { label: "Vunnet, 90 dagar", value: kr(stats.wonValue), hint: `${stats.won} affärer${stats.winRate !== null ? ` · ${stats.winRate} % vinst` : ""}` },
          {
            label: "Svarstid (median)",
            value: stats.medianResponseHours === null ? "–" : stats.medianResponseHours < 1 ? "< 1 h" : `${Math.round(stats.medianResponseHours)} h`,
            hint: stats.within24 === null ? "Mäts när ni flyttar från Ny" : `${stats.within24} % inom 24 h`,
          },
        ].map((k) => (
          <div key={k.label} className={`rounded-2xl bg-surface p-4 shadow-card ring-1 ${k.warn ? "ring-red-200" : "ring-line"}`}>
            <dt className="text-xs text-fg-muted">{k.label}</dt>
            <dd className={`mt-1 font-display text-2xl font-semibold tracking-[-0.02em] ${k.warn ? "text-red-700" : "text-fg"}`}>{k.value}</dd>
            <dd className={`mt-0.5 text-xs ${k.warn ? "text-red-700" : "text-fg-subtle"}`}>{k.hint}</dd>
          </div>
        ))}
      </dl>

      {(action.urgent.length > 0 || action.overdue.length > 0 || action.reportLeads.length > 0) && (
        <div className="mt-4 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <AlarmClock size={16} />
            Gör det här först
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {[...action.urgent.map((i) => ({ i, why: `Obesvarad ${ago(i.createdAt)}` })), ...action.overdue.map((i) => ({ i, why: `Påminnelse ${i.followUp === today() ? "idag" : dateSv(i.followUp!)}` })), ...action.reportLeads.map((i) => ({ i, why: "Fick rapporten, följ upp" }))].map(({ i, why }) => (
              <li key={i.id + why}>
                <button type="button" onClick={() => setOpenId(i.id)} className="rounded-full bg-white px-3 py-1.5 text-sm text-fg ring-1 ring-amber-200 hover:ring-amber-400">
                  <span className="font-medium">{i.name}</span> <span className="text-fg-muted">· {why}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Verktygsrad */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-surface p-1 ring-1 ring-line">
          {(
            [
              ["tavla", Columns3, "Tavla"],
              ["lista", List, "Lista"],
              ["statistik", BarChart3, "Statistik"],
            ] as const
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => setView(id)}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${view === id ? "bg-fg text-canvas" : "text-fg-muted hover:text-fg"}`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {pending && <Loader2 size={16} className="animate-spin text-fg-muted" />}
          {error && <span className="text-sm text-red-700">{error}</span>}
          {view !== "statistik" && (
            <label className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Sök" aria-label="Sök förfrågningar" className="h-9 w-48 rounded-full bg-surface pl-9 pr-3 text-sm ring-1 ring-inset ring-line focus:outline-none focus:ring-2 focus:ring-primary" />
            </label>
          )}
        </div>
      </div>

      {view === "tavla" && (
        <div className="mt-4 flex gap-3 overflow-x-auto pb-4">
          {pipelineStatuses.map((status) => {
            const column = filtered.filter((i) => i.status === status);
            const value = column.reduce((s, i) => s + (i.value ?? 0), 0);
            const nextStatus = pipelineStatuses[pipelineStatuses.indexOf(status) + 1];
            return (
              <section key={status} className="w-64 shrink-0 rounded-2xl bg-surface-sunken p-2.5 ring-1 ring-line">
                <header className="flex items-center justify-between px-1.5 pb-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusTone[status]}`}>{statusLabels[status]}</span>
                  <span className="text-xs text-fg-subtle">
                    {column.length}
                    {value ? ` · ${kr(value)}` : ""}
                  </span>
                </header>
                <div className="flex flex-col gap-2">
                  {column.map((i) => {
                    const overdue = i.followUp && i.followUp <= today() && isOpen(i.status);
                    return (
                      <article key={i.id} className="rounded-xl bg-surface p-3 shadow-card ring-1 ring-line transition-shadow hover:shadow-raised">
                        <button type="button" onClick={() => setOpenId(i.id)} className="block w-full text-left">
                          <p className="truncate font-medium text-fg">{i.name}</p>
                          {i.company && <p className="truncate text-xs text-fg-muted">{i.company}</p>}
                          <p className="mt-1.5 line-clamp-2 text-xs leading-snug text-fg-muted">{i.description}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="rounded-full bg-lilac-50 px-2 py-0.5 text-plum-800 ring-1 ring-lilac-200">{sourceLabel(i.source)}</span>
                            {i.value ? <span className="rounded-full bg-pine-50 px-2 py-0.5 font-medium text-pine-800">{kr(i.value)}</span> : null}
                            {i.followUp && isOpen(i.status) && (
                              <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 ${overdue ? "bg-red-100 text-red-800" : "bg-fg/[0.05] text-fg-muted"}`}>
                                <CalendarClock size={11} />
                                {dateSv(i.followUp)}
                              </span>
                            )}
                            <span className="ml-auto text-fg-subtle">{ago(i.createdAt)}</span>
                          </div>
                        </button>
                        {isOpen(status) && nextStatus && (
                          <div className="mt-2 flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => move(i, nextStatus === "forlorad" ? "vunnen" : nextStatus)}
                              className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-fg px-2 py-1 text-xs font-medium text-canvas hover:opacity-90"
                            >
                              {nextStatus === "forlorad" ? "Vunnen" : statusLabels[nextStatus]}
                              <ArrowRight size={12} />
                            </button>
                            <button type="button" onClick={() => setOpenId(i.id)} className="rounded-lg px-2 py-1 text-xs text-fg-muted ring-1 ring-line hover:text-fg">
                              Öppna
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                  {column.length === 0 && <p className="px-1.5 py-4 text-center text-xs text-fg-subtle">Tomt</p>}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {view === "lista" && (
        <div className="mt-4 overflow-x-auto rounded-2xl bg-surface shadow-card ring-1 ring-line">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-label text-fg-subtle">
                <th className="px-4 py-3 font-semibold">Namn</th>
                <th className="px-4 py-3 font-semibold">Källa</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Värde</th>
                <th className="px-4 py-3 font-semibold">Påminnelse</th>
                <th className="px-4 py-3 font-semibold">Inkom</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((i) => (
                <tr key={i.id} onClick={() => setOpenId(i.id)} className="cursor-pointer border-b border-line last:border-0 hover:bg-fg/[0.02]">
                  <td className="px-4 py-3">
                    <p className="font-medium text-fg">{i.name}</p>
                    <p className="text-xs text-fg-muted">{i.company || i.email}</p>
                  </td>
                  <td className="px-4 py-3 text-fg-muted">{sourceLabel(i.source)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusTone[i.status]}`}>{statusLabels[i.status]}</span>
                  </td>
                  <td className="px-4 py-3 text-fg-muted">{i.value ? kr(i.value) : "–"}</td>
                  <td className="px-4 py-3 text-fg-muted">{i.followUp && isOpen(i.status) ? dateSv(i.followUp) : "–"}</td>
                  <td className="px-4 py-3 text-fg-muted">{dateSv(i.createdAt)}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-fg-muted">
                    Inga förfrågningar.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {view === "statistik" && <Stats stats={stats} />}

      {selected &&
        createPortal(
          <InquiryDrawer
            inquiry={selected}
            onClose={() => setOpenId(null)}
            onMove={(s, reason) => move(selected, s, reason)}
            onPatch={(p) => {
              patch(selected.id, p);
              run(() => updateInquiryDetails(selected.id, { value: p.value, followUp: p.followUp, owner: p.owner }));
            }}
            onNote={(note) => patch(selected.id, { notes: [...selected.notes, note] })}
            onError={setError}
          />,
          document.body,
        )}
    </div>
  );
}

function Stats({ stats }: { stats: ReturnType<typeof pipelineStats> }) {
  const max = Math.max(1, ...stats.months.map((m) => m.total));
  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="rounded-2xl bg-surface p-5 shadow-card ring-1 ring-line">
        <p className="font-display text-lg font-semibold text-fg">Från källa till affär</p>
        <p className="text-sm text-fg-muted">Senaste 90 dagarna. Visar vilka knappar och verktyg som faktiskt ger kunder.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-label text-fg-subtle">
                <th className="py-2 font-semibold">Källa</th>
                <th className="py-2 text-right font-semibold">Förfrågningar</th>
                <th className="py-2 text-right font-semibold">Kontaktade</th>
                <th className="py-2 text-right font-semibold">Möte+</th>
                <th className="py-2 text-right font-semibold">Vunna</th>
                <th className="py-2 text-right font-semibold">Värde</th>
              </tr>
            </thead>
            <tbody>
              {stats.bySource.map(([source, r]) => (
                <tr key={source} className="border-t border-line">
                  <td className="py-2.5 text-fg">{source}</td>
                  <td className="py-2.5 text-right tabular-nums">{r.total}</td>
                  <td className="py-2.5 text-right tabular-nums text-fg-muted">{r.contacted}</td>
                  <td className="py-2.5 text-right tabular-nums text-fg-muted">{r.meeting}</td>
                  <td className="py-2.5 text-right font-medium tabular-nums text-pine-800">{r.won}</td>
                  <td className="py-2.5 text-right tabular-nums text-fg-muted">{r.value ? kr(r.value) : "–"}</td>
                </tr>
              ))}
              {stats.bySource.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-fg-muted">
                    Inga förfrågningar senaste 90 dagarna.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <div className="rounded-2xl bg-surface p-5 shadow-card ring-1 ring-line">
        <p className="font-display text-lg font-semibold text-fg">Per månad</p>
        <p className="text-sm text-fg-muted">Förfrågningar och hur många som blev affärer.</p>
        <div className="mt-6 flex h-44 items-end gap-3">
          {stats.months.map((m) => (
            <div key={m.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <span className="text-xs tabular-nums text-fg-muted">{m.total || ""}</span>
              <div className="relative w-full overflow-hidden rounded-t-lg bg-lilac-200" style={{ height: `${Math.max(m.total ? 6 : 1, (m.total / max) * 100)}%` }}>
                <div className="absolute inset-x-0 bottom-0 bg-pine-600" style={{ height: m.total ? `${(m.won / m.total) * 100}%` : 0 }} />
              </div>
              <span className="text-xs capitalize text-fg-subtle">{m.label}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 flex items-center gap-4 text-xs text-fg-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-lilac-200" />
            Förfrågningar
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-pine-600" />
            Vunna
          </span>
        </p>
      </div>
    </div>
  );
}

function InquiryDrawer({
  inquiry: i,
  onClose,
  onMove,
  onPatch,
  onNote,
  onError,
}: {
  inquiry: Inquiry;
  onClose: () => void;
  onMove: (s: PipelineStatus, reason?: string) => void;
  onPatch: (p: Partial<Inquiry>) => void;
  onNote: (n: InquiryNote) => void;
  onError: (e: string | null) => void;
}) {
  const [note, setNote] = useState("");
  const [value, setValue] = useState(i.value ? String(i.value) : "");
  const [losing, setLosing] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, start] = useTransition();
  const mailto = `mailto:${i.email}?subject=${encodeURIComponent(`Re: er förfrågan${i.company ? ` – ${i.company}` : ""}`)}&body=${encodeURIComponent(`Hej ${i.name.split(" ")[0]}!\n\n`)}`;

  function saveNote() {
    const text = note.trim();
    if (!text) return;
    start(async () => {
      const r = await addInquiryNote(i.id, text);
      if (r.error) onError(r.error);
      else if (r.note) {
        onNote(r.note);
        setNote("");
      }
    });
  }

  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-ink-950/30 backdrop-blur-[2px]" onClick={onClose}>
      <aside role="dialog" aria-label={`Förfrågan från ${i.name}`} className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-canvas shadow-pop" onClick={(e) => e.stopPropagation()}>
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-canvas/95 px-6 py-5 backdrop-blur">
          <div className="min-w-0">
            <p className="truncate font-display text-xl font-semibold text-fg">{i.name}</p>
            <p className="text-sm text-fg-muted">
              {i.company ? `${i.company} · ` : ""}
              {new Date(i.createdAt).toLocaleString("sv-SE", { dateStyle: "medium", timeStyle: "short" })}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Stäng" className="rounded-full p-1.5 text-fg-muted hover:bg-fg/5 hover:text-fg">
            <X size={20} />
          </button>
        </header>

        <div className="space-y-6 px-6 py-5">
          {/* Kontakt */}
          <div className="flex flex-wrap gap-2">
            {i.email && (
              <a href={mailto} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover">
                <Mail size={15} />
                Svara via mejl
              </a>
            )}
            {i.phone && (
              <a href={`tel:${i.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-2 text-sm font-medium text-fg ring-1 ring-line hover:ring-line-strong">
                <Phone size={15} />
                {i.phone}
              </a>
            )}
            <a href={`/admin/offerter/ny?forfragan=${i.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-2 text-sm font-medium text-fg ring-1 ring-line hover:ring-line-strong">
              <FileSignature size={15} />
              Skapa offert
            </a>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                start(async () => {
                  const r = await convertInquiryToCustomer(i.id);
                  if (r?.error) onError(r.error);
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-2 text-sm font-medium text-fg ring-1 ring-line hover:ring-line-strong disabled:opacity-60"
            >
              <UserPlus size={15} />
              {i.customerId ? "Öppna kunden" : "Gör till kund"}
            </button>
          </div>

          {/* Status */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Status</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {pipelineStatuses.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={i.status === s}
                  onClick={() => (s === "forlorad" ? setLosing(true) : onMove(s))}
                  className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${i.status === s ? `${statusTone[s]} ring-2 ring-fg/20` : "bg-surface text-fg-muted ring-1 ring-line hover:text-fg"}`}
                >
                  {statusLabels[s]}
                </button>
              ))}
            </div>
            {losing && (
              <div className="mt-2 flex gap-2">
                <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Varför? (t.ex. pris, timing, valde annan)" className="h-9 flex-1 rounded-lg bg-surface px-3 text-sm ring-1 ring-inset ring-line-strong focus:outline-none focus:ring-2 focus:ring-primary" />
                <button
                  type="button"
                  onClick={() => {
                    onMove("forlorad", reason);
                    setLosing(false);
                  }}
                  className="rounded-lg bg-fg px-3 text-sm font-medium text-canvas"
                >
                  Spara
                </button>
              </div>
            )}
            {i.status === "forlorad" && i.lostReason && <p className="mt-2 text-sm text-fg-muted">Orsak: {i.lostReason}</p>}
          </div>

          {/* Värde, ansvarig, påminnelse */}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Uppskattat värde</span>
              <div className="relative mt-2">
                <input
                  inputMode="numeric"
                  value={value}
                  onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ""))}
                  onBlur={() => onPatch({ value: value ? Number(value) : null })}
                  placeholder="0"
                  className="h-10 w-full rounded-lg bg-surface px-3 pr-10 text-sm ring-1 ring-inset ring-line-strong focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-fg-subtle">kr</span>
              </div>
            </label>
            <div>
              <span className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Ansvarig</span>
              <div className="mt-2 flex gap-1.5">
                {owners.map((o) => (
                  <button
                    key={o}
                    type="button"
                    aria-pressed={i.owner === o}
                    onClick={() => onPatch({ owner: i.owner === o ? null : o })}
                    className={`h-10 flex-1 rounded-lg text-sm font-medium ${i.owner === o ? "bg-fg text-canvas" : "bg-surface text-fg-muted ring-1 ring-line hover:text-fg"}`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {isOpen(i.status) && (
            <div>
              <span className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Påminnelse</span>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {[
                  ["I morgon", 1],
                  ["Om 3 dagar", 3],
                  ["Nästa vecka", 7],
                  ["Om 2 veckor", 14],
                ].map(([label, days]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onPatch({ followUp: plusDays(days as number) })}
                    className={`rounded-full px-3 py-1.5 text-sm ${i.followUp === plusDays(days as number) ? "bg-fg text-canvas" : "bg-surface text-fg-muted ring-1 ring-line hover:text-fg"}`}
                  >
                    {label}
                  </button>
                ))}
                <input
                  type="date"
                  value={i.followUp ?? ""}
                  onChange={(e) => onPatch({ followUp: e.target.value || null })}
                  aria-label="Välj datum för påminnelse"
                  className="h-9 rounded-full bg-surface px-3 text-sm ring-1 ring-inset ring-line focus:outline-none focus:ring-2 focus:ring-primary"
                />
                {i.followUp && (
                  <button type="button" onClick={() => onPatch({ followUp: null })} className="text-sm text-fg-muted underline-offset-4 hover:underline">
                    Ta bort
                  </button>
                )}
              </div>
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-fg-subtle">
                <Clock size={12} />
                Påminnelsen kommer i morgonmejlet den dagen.
              </p>
            </div>
          )}

          {/* Förfrågan */}
          <div className="rounded-2xl bg-surface p-5 shadow-card ring-1 ring-line">
            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-lilac-100 px-2.5 py-0.5 text-xs font-medium text-plum-800">
                <MapPin size={11} />
                {sourceLabel(i.source)}
                {i.page ? ` · ${i.page}` : ""}
              </span>
              {i.categories.filter((c) => c !== "vet-inte").map((c) => (
                <span key={c} className="rounded-full bg-fg/[0.05] px-2.5 py-0.5 text-xs text-fg-muted">
                  {projectCategoryLabels[c]}
                </span>
              ))}
            </div>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-fg">
              <Linkified text={i.description} />
            </p>
            {(i.budget !== "vet-inte" || i.timeline !== "utforskar") && (
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3 text-sm">
                <div>
                  <dt className="text-xs text-fg-subtle">Budget</dt>
                  <dd className="text-fg">{projectBudgetLabels[i.budget]}</dd>
                </div>
                <div>
                  <dt className="text-xs text-fg-subtle">Tidsram</dt>
                  <dd className="text-fg">{projectTimelineLabels[i.timeline]}</dd>
                </div>
              </dl>
            )}
            {i.email && <p className="mt-3 break-all text-sm text-fg-muted">{i.email}</p>}
          </div>

          {/* Anteckningar */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Anteckningar och historik</p>
            <div className="mt-2 flex gap-2">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) saveNote();
                }}
                rows={2}
                placeholder="T.ex. Ringde, vill ha offert på hemsida + bokning. Budget ca 40 000."
                className="flex-1 resize-none rounded-xl bg-surface px-3 py-2 text-sm ring-1 ring-inset ring-line-strong focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button type="button" onClick={saveNote} disabled={busy || !note.trim()} aria-label="Spara anteckning" className="self-end rounded-xl bg-fg p-2.5 text-canvas disabled:opacity-40">
                {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              </button>
            </div>
            <ol className="mt-4 space-y-3 border-l border-line pl-4">
              {[...i.notes].reverse().map((n, idx) => {
                const isStatus = n.text.startsWith("Status: ");
                const status = n.text.slice(8).split(" ")[0] as PipelineStatus;
                return (
                  <li key={idx} className="relative">
                    <span className={`absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-canvas ${isStatus ? "bg-ink-300" : "bg-primary"}`} />
                    <p className="text-xs text-fg-subtle">
                      {new Date(n.at).toLocaleString("sv-SE", { dateStyle: "medium", timeStyle: "short" })}
                      {n.author ? ` · ${n.author}` : ""}
                    </p>
                    {isStatus ? (
                      <p className="text-sm text-fg-muted">
                        Flyttad till <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusTone[status] ?? ""}`}>{statusLabels[status] ?? status}</span>
                        {n.text.includes("(") ? ` ${n.text.slice(n.text.indexOf("("))}` : ""}
                      </p>
                    ) : (
                      <p className="whitespace-pre-line text-sm text-fg">{n.text}</p>
                    )}
                  </li>
                );
              })}
              <li className="relative">
                <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-lilac-300 ring-4 ring-canvas" />
                <p className="text-xs text-fg-subtle">{new Date(i.createdAt).toLocaleString("sv-SE", { dateStyle: "medium", timeStyle: "short" })}</p>
                <p className="text-sm text-fg-muted">Förfrågan kom in via {sourceLabel(i.source).toLowerCase()}</p>
              </li>
            </ol>
          </div>

          <form
            action={deleteInquiry.bind(null, i.id)}
            onSubmit={(e) => !confirm(`Ta bort förfrågan från ${i.name}? Det går inte att ångra.`) && e.preventDefault()}
            className="border-t border-line pt-4"
          >
            <button type="submit" className="flex items-center gap-1.5 text-sm text-fg-muted hover:text-red-700">
              <Trash2 size={14} />
              Ta bort förfrågan
            </button>
          </form>
          {i.status === "vunnen" && (
            <p className="flex items-center gap-2 rounded-xl bg-pine-50 px-4 py-3 text-sm text-pine-900 ring-1 ring-pine-100">
              <Check size={16} />
              Vunnen{i.value ? `: ${kr(i.value)}` : ""}. Snyggt!
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
