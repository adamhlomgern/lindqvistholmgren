"use client";

import { useEffect, useId, useState, useTransition } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronDown,
  Copy,
  CopyPlus,
  Download,
  Eye,
  GripVertical,
  Loader2,
  Lock,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { deleteOffer, deleteOfferBlock, duplicateOffer, markOfferSent, saveOffer, saveOfferBlock, sendOffer, type OfferDraft } from "@/lib/actions/offers";
import {
  chapters,
  money,
  newSection,
  offerStatusLabels,
  offerStatusTone,
  offerTotals,
  presets,
  sectionSum,
  sectionTypeLabels,
  uid,
  VAT,
  type CaseItem,
  type Offer,
  type OfferSection,
  type SectionType,
} from "@/lib/offers/model";
import type { SavedBlock } from "@/lib/offers/data";

const SITE = "https://lindqvistholmgren.se";
const input =
  "w-full rounded-lg bg-surface px-3 py-2 text-sm text-fg ring-1 ring-inset ring-line-strong placeholder:text-fg-subtle focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-surface-sunken disabled:text-fg-muted";

export type EditorCase = CaseItem;
export type EditorQuote = { quote: string; name: string; role: string; avatar: string };

// Ge blocket (och alla rader i det) nya id:n när det kopieras eller
// infogas från ett sparat block, så att inget krockar.
function fresh(section: OfferSection): OfferSection {
  const s = structuredClone(section) as OfferSection;
  s.id = uid();
  if (s.type === "priser") s.rows = s.rows.map((r) => ({ ...r, id: uid() }));
  if (s.type === "tidsplan") s.steps = s.steps.map((r) => ({ ...r, id: uid() }));
  if (s.type === "tillval") s.items = s.items.map((r) => ({ ...r, id: uid() }));
  if (s.type === "nyckeltal") s.items = s.items.map((r) => ({ ...r, id: uid() }));
  return s;
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-xs font-semibold uppercase tracking-label text-fg-subtle">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

// Offerteditorn: fritt bygge av block i valfri ordning och omfattning.
// Infoga block var som helst, använd färdiga delar eller egna sparade
// block. Summan räknas medan man skriver. Inget skickas förrän ni trycker.
export function OfferEditor({ offer, cases, quotes, savedBlocks: initialBlocks }: { offer: Offer; cases: EditorCase[]; quotes: EditorQuote[]; savedBlocks: SavedBlock[] }) {
  const locked = offer.status === "godkand";
  const [draft, setDraft] = useState<OfferDraft>({
    title: offer.title,
    customerName: offer.customerName,
    customerCompany: offer.customerCompany,
    customerEmail: offer.customerEmail,
    contactPerson: offer.contactPerson,
    intro: offer.intro,
    validUntil: offer.validUntil,
    pricesExVat: offer.pricesExVat,
    coverImage: offer.coverImage,
    sections: offer.sections,
  });
  const [saved, setSaved] = useState(initialBlocks);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [sendOpen, setSendOpen] = useState(false);
  const [insertAt, setInsertAt] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const dndId = useId();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const link = `${SITE}/offert/${offer.token}`;
  const allOptions = draft.sections.flatMap((s) => (s.type === "tillval" ? s.items.map((i) => i.id) : []));
  const base = offerTotals(draft.sections);
  const max = offerTotals(draft.sections, allOptions);
  const chapterNo = new Map(chapters(draft.sections).map((c) => [c.id, c.number]));

  function set<K extends keyof OfferDraft>(key: K, value: OfferDraft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
    setDirty(true);
  }
  const setSections = (sections: OfferSection[]) => set("sections", sections);
  function insert(blocks: OfferSection[]) {
    const at = insertAt ?? draft.sections.length;
    const added = blocks.map(fresh);
    setSections([...draft.sections.slice(0, at), ...added, ...draft.sections.slice(at)]);
    setInsertAt(null);
    if (added[0]) setTimeout(() => document.getElementById(`block-${added[0].id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  }
  function save() {
    start(async () => {
      const r = await saveOffer(offer.id, draft);
      if (r.error) setMessage({ kind: "error", text: r.error });
      else {
        setDirty(false);
        setMessage({ kind: "ok", text: "Sparat" });
        setTimeout(() => setMessage(null), 1800);
      }
    });
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        if (!locked) save();
      }
    };
    const onLeave = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeunload", onLeave);
    };
  });

  function onDrag(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setSections(
      arrayMove(
        draft.sections,
        draft.sections.findIndex((s) => s.id === active.id),
        draft.sections.findIndex((s) => s.id === over.id),
      ),
    );
  }

  const coverChoices = [...new Set(cases.map((c) => c.image).filter(Boolean))].slice(0, 12);

  return (
    <div className="pb-20 md:pb-0">
      {/* Verktygsrad */}
      <div className="z-30 -mx-4 -mt-6 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:-mt-10 sm:px-6 md:sticky md:-top-10 md:-mx-10 md:px-10">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/admin/offerter" aria-label="Tillbaka till offerter" className="flex h-8 w-8 items-center justify-center rounded-full text-fg-muted hover:bg-fg/5 hover:text-fg">
            <ArrowLeft size={17} />
          </Link>
          <div className="min-w-0">
            <p className="truncate font-display font-semibold text-fg">{draft.title || "Offert"}</p>
            <p className="text-xs text-fg-muted">
              Offert {offer.number} · <span className={`rounded-full px-2 py-0.5 font-semibold ${offerStatusTone[offer.status]}`}>{offerStatusLabels[offer.status]}</span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {message && <span className={`w-full text-sm sm:w-auto ${message.kind === "ok" ? "text-pine-700" : "text-red-700"}`}>{message.text}</span>}
          {dirty && !pending && !message && <span className="hidden text-xs text-fg-muted sm:inline">Osparade ändringar</span>}
          <a href={`/offert/${offer.token}?forhandsvisning=1`} target="_blank" rel="noreferrer" aria-label="Förhandsgranska" className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-2 text-sm font-medium text-fg ring-1 ring-line hover:ring-line-strong sm:px-3.5">
            <Eye size={15} />
            <span className="hidden sm:inline">Förhandsgranska</span>
          </a>
          <a
            href={`/api/admin/offerter/${offer.id}/pdf`}
            onClick={(e) => {
              if (dirty) {
                e.preventDefault();
                setMessage({ kind: "error", text: "Spara först, så kommer ändringarna med i PDF:en" });
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-2 text-sm font-medium text-fg ring-1 ring-line hover:ring-line-strong sm:px-3.5"
          >
            <Download size={15} />
            PDF
          </a>
          {!locked && (
            <button type="button" onClick={save} disabled={pending || !dirty} className="inline-flex items-center gap-1.5 rounded-full bg-fg px-4 py-2 text-sm font-semibold text-canvas disabled:opacity-40">
              {pending ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
              Spara
            </button>
          )}
          <button
            type="button"
            onClick={() => (dirty ? setMessage({ kind: "error", text: "Spara först" }) : setSendOpen(true))}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            <Send size={15} />
            {offer.sentAt ? "Skicka igen" : "Skicka"}
          </button>
        </div>
      </div>

      {locked && (
        <p className="mb-6 flex items-center gap-2 rounded-2xl bg-pine-50 px-4 py-3 text-sm text-pine-900 ring-1 ring-pine-100">
          <Lock size={15} />
          Godkänd av {offer.acceptedBy} {offer.acceptedAt ? new Date(offer.acceptedAt).toLocaleDateString("sv-SE") : ""}. Den går inte att ändra. Duplicera den om ni behöver en ny version.
        </p>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <fieldset disabled={locked} className="min-w-0">
          <div className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line sm:p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Rubrik" className="sm:col-span-2">
                <input value={draft.title} onChange={(e) => set("title", e.target.value)} className={`${input} font-display text-base font-semibold`} placeholder="T.ex. Ny hemsida och bokningssystem" />
              </Field>
              <Field label="Kontaktperson hos kunden">
                <input value={draft.customerName} onChange={(e) => set("customerName", e.target.value)} className={input} placeholder="Anna Ek" />
              </Field>
              <Field label="Företag">
                <input value={draft.customerCompany ?? ""} onChange={(e) => set("customerCompany", e.target.value)} className={input} placeholder="Ek Klinik AB" />
              </Field>
              <Field label="Kundens e-post">
                <input value={draft.customerEmail ?? ""} onChange={(e) => set("customerEmail", e.target.value)} className={input} placeholder="anna@ekklinik.se" type="email" />
              </Field>
              <Field label="Giltig till">
                <input type="date" value={draft.validUntil ?? ""} onChange={(e) => set("validUntil", e.target.value || null)} className={`${input} block min-h-[38px] min-w-0 appearance-none`} />
              </Field>
              <div>
                <span className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Från</span>
                <div className="mt-1.5 flex gap-1.5">
                  {["Ada", "Malin"].map((n) => (
                    <button key={n} type="button" onClick={() => set("contactPerson", draft.contactPerson === n ? null : n)} className={`h-9 flex-1 rounded-lg text-sm font-medium ${draft.contactPerson === n ? "bg-fg text-canvas" : "bg-surface text-fg-muted ring-1 ring-line hover:text-fg"}`}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Priser anges</span>
                <div className="mt-1.5 flex gap-1.5">
                  {[
                    [true, "Ex. moms"],
                    [false, "Inkl. moms"],
                  ].map(([v, l]) => (
                    <button key={String(v)} type="button" onClick={() => set("pricesExVat", v as boolean)} className={`h-9 flex-1 rounded-lg text-sm font-medium ${draft.pricesExVat === v ? "bg-fg text-canvas" : "bg-surface text-fg-muted ring-1 ring-line hover:text-fg"}`}>
                      {l as string}
                    </button>
                  ))}
                </div>
              </div>
              <Field label="Inledning" className="sm:col-span-2">
                <textarea value={draft.intro ?? ""} onChange={(e) => set("intro", e.target.value)} rows={3} className={`${input} resize-y`} placeholder="Ett par personliga rader till kunden." />
              </Field>
              <div className="sm:col-span-2">
                <span className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Försättsbild (valfri)</span>
                <div className="mt-1.5 flex gap-2 overflow-x-auto pb-1">
                  <button type="button" onClick={() => set("coverImage", null)} className={`flex h-16 w-24 shrink-0 items-center justify-center rounded-lg bg-pine-900 text-xs text-white ${!draft.coverImage ? "ring-2 ring-primary ring-offset-2" : ""}`}>
                    Ingen bild
                  </button>
                  {coverChoices.map((src) => (
                    <button key={src} type="button" onClick={() => set("coverImage", src)} className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg ring-1 ring-line ${draft.coverImage === src ? "ring-2 ring-primary ring-offset-2" : ""}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- förhandsvisning */}
                      <img src={src} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
                <input value={draft.coverImage && !coverChoices.includes(draft.coverImage) ? draft.coverImage : ""} onChange={(e) => set("coverImage", e.target.value || null)} placeholder="…eller klistra in en bildlänk (https://…)" className={`${input} mt-2`} />
              </div>
            </div>
          </div>

          <InsertButton onClick={() => setInsertAt(0)} disabled={locked} />
          <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDrag}>
            <SortableContext items={draft.sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
              <ol>
                {draft.sections.map((s, i) => (
                  <li key={s.id} id={`block-${s.id}`} className="scroll-mt-28">
                    <SectionCard
                      section={s}
                      chapterNumber={chapterNo.get(s.id)}
                      cases={cases}
                      quotes={quotes}
                      onChange={(next) => setSections(draft.sections.map((x) => (x.id === s.id ? next : x)))}
                      onRemove={() => setSections(draft.sections.filter((x) => x.id !== s.id))}
                      onDuplicate={() => setSections([...draft.sections.slice(0, i + 1), fresh(s), ...draft.sections.slice(i + 1)])}
                      onSaveBlock={(name) =>
                        start(async () => {
                          const r = await saveOfferBlock(name, s);
                          if (r.error) setMessage({ kind: "error", text: r.error });
                          else {
                            setSaved((b) => [{ id: r.id!, name, section: s }, ...b]);
                            setMessage({ kind: "ok", text: `"${name}" sparat bland dina block` });
                            setTimeout(() => setMessage(null), 2500);
                          }
                        })
                      }
                    />
                    <InsertButton onClick={() => setInsertAt(i + 1)} disabled={locked} />
                  </li>
                ))}
              </ol>
            </SortableContext>
          </DndContext>
          {draft.sections.length === 0 && <p className="py-6 text-center text-sm text-fg-muted">Tom offert. Tryck + för att lägga till block.</p>}
        </fieldset>

        <aside>
          <div className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line">
              <p className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Summa{draft.pricesExVat ? " ex. moms" : ""}</p>
              <p className="mt-2 font-display text-3xl font-semibold tracking-[-0.02em] text-fg">{money(base.oneTime)}</p>
              <p className="text-sm text-fg-muted">engångskostnad{draft.pricesExVat ? ` · ${money(base.oneTime * (1 + VAT))} inkl. moms` : ""}</p>
              {base.monthly > 0 && (
                <p className="mt-2 font-display text-xl font-semibold text-fg">
                  + {money(base.monthly)}
                  <span className="text-sm font-normal text-fg-muted">/mån</span>
                </p>
              )}
              {(max.oneTime !== base.oneTime || max.monthly !== base.monthly) && (
                <p className="mt-2 text-xs text-fg-muted">
                  Med alla tillval: {money(max.oneTime)}
                  {max.monthly ? ` + ${money(max.monthly)}/mån` : ""}
                </p>
              )}
            </div>

            {draft.sections.length > 0 && (
              <div className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line">
                <p className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Innehåll</p>
                <ol className="mt-2 max-h-72 space-y-0.5 overflow-y-auto text-sm">
                  {draft.sections.map((s) => (
                    <li key={s.id}>
                      <a href={`#block-${s.id}`} className={`flex items-center gap-2 rounded-md px-2 py-1 hover:bg-fg/[0.04] ${s.type === "kapitel" ? "font-semibold text-fg" : "pl-5 text-fg-muted"}`}>
                        {s.type === "kapitel" && <span className="font-display text-xs text-plum-700">{chapterNo.get(s.id)}</span>}
                        <span className="truncate">{s.type === "sidbrytning" ? "— sidbrytning —" : s.title || sectionTypeLabels[s.type].label}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <div className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line">
              <p className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Länk till kunden</p>
              <p className="mt-2 break-all text-sm text-fg-muted">{link}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(link).catch(() => {});
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-surface-sunken px-3 py-1.5 text-xs font-medium text-fg ring-1 ring-line"
                >
                  {copied ? <Check size={13} className="text-pine-700" /> : <Copy size={13} />}
                  {copied ? "Kopierad" : "Kopiera"}
                </button>
                {offer.status === "utkast" && (
                  <button type="button" onClick={() => start(async () => void (await markOfferSent(offer.id)))} className="inline-flex items-center gap-1.5 rounded-full bg-surface-sunken px-3 py-1.5 text-xs font-medium text-fg ring-1 ring-line">
                    Markera som skickad
                  </button>
                )}
              </div>
              <p className="mt-2 text-xs text-fg-subtle">Skickar ni själva (länk eller PDF), markera den som skickad så kan kunden godkänna online.</p>
            </div>

            <div className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line">
              <p className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Händelser</p>
              <ol className="mt-3 space-y-2 text-sm">
                {[
                  [offer.createdAt, "Skapad"],
                  [offer.sentAt, "Skickad"],
                  [offer.viewedAt, "Öppnad av kunden"],
                  [offer.acceptedAt, `Godkänd av ${offer.acceptedBy ?? ""}`],
                  [offer.declinedAt, `Nekad${offer.declineReason ? `: ${offer.declineReason}` : ""}`],
                ]
                  .filter(([at]) => at)
                  .map(([at, label]) => (
                    <li key={label as string} className="flex gap-2">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                      <span>
                        <span className="text-fg">{label}</span>
                        <span className="block text-xs text-fg-subtle">{new Date(at as string).toLocaleString("sv-SE", { dateStyle: "medium", timeStyle: "short" })}</span>
                      </span>
                    </li>
                  ))}
              </ol>
            </div>

            <div className="flex items-center justify-between px-1 text-sm">
              <button type="button" onClick={() => start(async () => void (await duplicateOffer(offer.id)))} className="text-fg-muted hover:text-fg">
                Duplicera offerten
              </button>
              <button type="button" onClick={() => confirm("Ta bort offerten? Länken slutar fungera.") && start(async () => void (await deleteOffer(offer.id)))} className="flex items-center gap-1 text-fg-muted hover:text-red-700">
                <Trash2 size={14} />
                Ta bort
              </button>
            </div>
          </div>
        </aside>
      </div>

      {insertAt !== null &&
        createPortal(
          <Palette
            saved={saved}
            onPick={insert}
            onClose={() => setInsertAt(null)}
            onDeleteSaved={(id) => {
              setSaved((b) => b.filter((x) => x.id !== id));
              start(async () => void (await deleteOfferBlock(id)));
            }}
          />,
          document.body,
        )}
      {/* Mobil: Spara alltid nära till hands när något är ändrat. */}
      {dirty && !locked && (
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-40 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-fg px-6 py-3 text-sm font-semibold text-canvas shadow-pop md:hidden"
        >
          {pending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
          Spara ändringar
        </button>
      )}
      {sendOpen && createPortal(<SendDialog offer={{ ...offer, ...draft }} onClose={() => setSendOpen(false)} />, document.body)}
    </div>
  );
}

function InsertButton({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  if (disabled) return <div className="h-3" />;
  return (
    <div className="group relative flex h-8 items-center justify-center">
      <span className="absolute inset-x-6 top-1/2 h-px bg-line opacity-0 transition-opacity group-hover:opacity-100" />
      <button type="button" onClick={onClick} aria-label="Lägg till block här" className="relative flex h-7 items-center gap-1 rounded-full bg-surface px-2.5 text-xs font-medium text-fg-muted opacity-60 ring-1 ring-line transition-all hover:text-fg hover:opacity-100 hover:ring-primary group-hover:opacity-100">
        <Plus size={13} />
        Lägg till
      </button>
    </div>
  );
}

function Palette({ saved, onPick, onClose, onDeleteSaved }: { saved: SavedBlock[]; onPick: (blocks: OfferSection[]) => void; onClose: () => void; onDeleteSaved: (id: string) => void }) {
  const [tab, setTab] = useState<"block" | "fardiga" | "mina">("block");
  const groups = ["Struktur", "Innehåll", "Pris", "Förtroende"] as const;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink-950/40 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-label="Lägg till block" className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-surface shadow-pop" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div className="inline-flex rounded-full bg-surface-sunken p-1 ring-1 ring-line">
            {(
              [
                ["block", "Block"],
                ["fardiga", "Färdiga delar"],
                ["mina", `Mina block${saved.length ? ` (${saved.length})` : ""}`],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setTab(id)} className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${tab === id ? "bg-fg text-canvas" : "text-fg-muted hover:text-fg"}`}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" onClick={onClose} aria-label="Stäng" className="rounded-full p-1.5 text-fg-muted hover:bg-fg/5">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto p-6">
          {tab === "block" &&
            groups.map((g) => (
              <div key={g} className="mb-5 last:mb-0">
                <p className="mb-2 text-xs font-semibold uppercase tracking-label text-fg-subtle">{g}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(Object.keys(sectionTypeLabels) as SectionType[])
                    .filter((t) => sectionTypeLabels[t].group === g)
                    .map((t) => (
                      <button key={t} type="button" onClick={() => onPick([newSection(t)])} className="flex items-start gap-2 rounded-xl bg-surface-sunken p-3 text-left ring-1 ring-line hover:ring-primary">
                        <Plus size={16} className="mt-0.5 shrink-0 text-primary" />
                        <span>
                          <span className="block text-sm font-medium text-fg">{sectionTypeLabels[t].label}</span>
                          <span className="block text-xs text-fg-muted">{sectionTypeLabels[t].hint}</span>
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            ))}
          {tab === "fardiga" && (
            <div className="grid gap-2">
              <p className="mb-1 text-sm text-fg-muted">Block med text att utgå från. Allt går att ändra efteråt.</p>
              {presets.map((p) => {
                const blocks = p.make();
                return (
                  <button key={p.id} type="button" onClick={() => onPick(blocks)} className="flex items-center justify-between gap-3 rounded-xl bg-surface-sunken p-4 text-left ring-1 ring-line hover:ring-primary">
                    <span>
                      <span className="block font-medium text-fg">{p.label}</span>
                      <span className="block text-xs text-fg-muted">{blocks.map((b) => b.title || sectionTypeLabels[b.type].label).join(" · ")}</span>
                    </span>
                    <Plus size={16} className="shrink-0 text-primary" />
                  </button>
                );
              })}
            </div>
          )}
          {tab === "mina" &&
            (saved.length === 0 ? (
              <p className="py-8 text-center text-sm text-fg-muted">
                Inga sparade block än. Tryck på bokmärket <Bookmark size={13} className="inline" /> på ett block för att spara det, t.ex. era villkor eller en text ni ofta använder.
              </p>
            ) : (
              <div className="grid gap-2">
                {saved.map((b) => (
                  <div key={b.id} className="flex items-center gap-2 rounded-xl bg-surface-sunken p-3 ring-1 ring-line">
                    <button type="button" onClick={() => onPick([b.section])} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <span className="shrink-0 rounded-full bg-lilac-100 px-2 py-0.5 text-[11px] font-semibold text-plum-800">{sectionTypeLabels[b.section.type]?.label ?? b.section.type}</span>
                      <span className="truncate font-medium text-fg">{b.name}</span>
                    </button>
                    <button type="button" onClick={() => confirm(`Ta bort "${b.name}" från dina block?`) && onDeleteSaved(b.id)} aria-label="Ta bort sparat block" className="rounded-lg p-1.5 text-fg-subtle hover:text-red-700">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

function SendDialog({ offer, onClose }: { offer: Offer; onClose: () => void }) {
  const first = offer.customerName.split(" ")[0];
  const [text, setText] = useState(first ? `Hej ${first}!\n\nTack för ett trevligt samtal. Här kommer vårt förslag. Säg till om ni vill ändra något, så justerar vi.` : "Hej!\n\nTack för ett trevligt samtal. Här kommer vårt förslag. Säg till om ni vill ändra något, så justerar vi.");
  const [how, setHow] = useState({ link: true, pdf: true });
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink-950/40 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-label="Skicka offerten" className="w-full max-w-lg rounded-3xl bg-surface p-6 shadow-pop" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <p className="font-display text-xl font-semibold text-fg">Skicka till {offer.customerEmail || "kunden"}</p>
          <button type="button" onClick={onClose} aria-label="Stäng" className="rounded-full p-1.5 text-fg-muted hover:bg-fg/5">
            <X size={18} />
          </button>
        </div>
        {state === "done" ? (
          <p className="mt-5 flex items-center gap-2 font-medium text-pine-800">
            <Check size={18} />
            Skickad! Ni ser i admin när kunden öppnat den.
          </p>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {[
                ["link", "Länk till offerten", "Kunden läser, väljer tillval och godkänner online"],
                ["pdf", "Bifoga PDF", "Snygg PDF att spara, skriva ut eller skicka vidare"],
              ].map(([key, label, hint]) => {
                const on = how[key as "link" | "pdf"];
                return (
                  <button key={key} type="button" onClick={() => setHow((h) => ({ ...h, [key]: !on }))} className={`flex items-start gap-2.5 rounded-xl p-3 text-left ring-1 ${on ? "bg-pine-50 ring-pine-300" : "bg-surface ring-line"}`}>
                    <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded ${on ? "bg-pine-700 text-white" : "ring-1 ring-line-strong"}`}>{on && <Check size={11} strokeWidth={3} />}</span>
                    <span>
                      <span className="block text-sm font-medium text-fg">{label}</span>
                      <span className="block text-xs text-fg-muted">{hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} className={`${input} mt-3 resize-y`} />
            {!offer.customerEmail && <p className="mt-2 text-sm text-red-700">Fyll i kundens e-post och spara först.</p>}
            {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
            <div className="mt-4 flex items-center justify-between gap-2">
              <a href={`/api/admin/offerter/${offer.id}/pdf`} className="text-sm text-fg-muted underline-offset-4 hover:text-fg hover:underline">
                Eller ladda ner PDF och skicka själv
              </a>
              <button
                type="button"
                disabled={!offer.customerEmail || state === "sending" || (!how.link && !how.pdf)}
                onClick={async () => {
                  setState("sending");
                  setError(null);
                  const r = await sendOffer(offer.id, text, how);
                  if (r.error) {
                    setError(r.error);
                    setState("idle");
                  } else setState("done");
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-on-primary disabled:opacity-50"
              >
                {state === "sending" ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                Skicka
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function SectionCard({
  section: s,
  chapterNumber,
  cases,
  quotes,
  onChange,
  onRemove,
  onDuplicate,
  onSaveBlock,
}: {
  section: OfferSection;
  chapterNumber?: string;
  cases: EditorCase[];
  quotes: EditorQuote[];
  onChange: (s: OfferSection) => void;
  onRemove: () => void;
  onDuplicate: () => void;
  onSaveBlock: (name: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: s.id });
  const [open, setOpen] = useState(true);
  const isChapter = s.type === "kapitel";
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`overflow-hidden rounded-3xl shadow-card ring-1 ${isChapter ? "bg-pine-900 text-white ring-pine-900" : s.type === "sidbrytning" ? "bg-surface-sunken ring-line" : "bg-surface ring-line"} ${isDragging ? "relative z-10 shadow-pop" : ""}`}
    >
      <div className={`flex items-center gap-2 px-4 py-3 ${open && s.type !== "sidbrytning" ? (isChapter ? "border-b border-white/10" : "border-b border-line") : ""}`}>
        <button type="button" {...attributes} {...listeners} aria-label="Flytta blocket" className={`cursor-grab touch-none active:cursor-grabbing ${isChapter ? "text-white/50 hover:text-white" : "text-fg-subtle hover:text-fg"}`}>
          <GripVertical size={17} />
        </button>
        {isChapter ? (
          <span className="font-display text-lg font-semibold text-lilac-300">{chapterNumber}</span>
        ) : (
          <span className="shrink-0 rounded-full bg-lilac-100 px-2.5 py-0.5 text-[11px] font-semibold text-plum-800">{sectionTypeLabels[s.type].label}</span>
        )}
        {s.type === "sidbrytning" ? (
          <span className="flex-1 text-sm text-fg-muted">Ny sida i PDF:en (syns inte på webben)</span>
        ) : (
          <input
            value={s.title}
            onChange={(e) => onChange({ ...s, title: e.target.value })}
            placeholder={s.type === "citat" || s.type === "bild" ? "Rubrik (valfri)" : "Rubrik"}
            aria-label="Blockets rubrik"
            className={`min-w-0 flex-1 bg-transparent font-display text-base font-semibold focus:outline-none ${isChapter ? "text-white placeholder:text-white/40" : "text-fg"}`}
          />
        )}
        {s.type === "priser" && <span className="hidden text-sm tabular-nums text-fg-muted sm:inline">{money(sectionSum(s))}</span>}
        <div className={`flex items-center ${isChapter ? "text-white/60" : "text-fg-muted"}`}>
          {s.type !== "sidbrytning" && (
            <>
              <button type="button" onClick={() => { const n = prompt("Namn på blocket i Mina block:", s.title || sectionTypeLabels[s.type].label); if (n) onSaveBlock(n); }} aria-label="Spara som eget block" title="Spara som eget block" className="rounded-lg p-1.5 hover:bg-fg/5">
                <Bookmark size={15} />
              </button>
              <button type="button" onClick={onDuplicate} aria-label="Duplicera blocket" title="Duplicera" className="rounded-lg p-1.5 hover:bg-fg/5">
                <CopyPlus size={15} />
              </button>
              <button type="button" onClick={() => setOpen((v) => !v)} aria-label="Visa eller dölj" className="rounded-lg p-1.5 hover:bg-fg/5">
                <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
              </button>
            </>
          )}
          <button type="button" onClick={() => confirm("Ta bort blocket?") && onRemove()} aria-label="Ta bort blocket" className="rounded-lg p-1.5 hover:bg-red-50 hover:text-red-700">
            <Trash2 size={15} />
          </button>
        </div>
      </div>
      {open && s.type !== "sidbrytning" && (
        <div className="p-4 sm:p-5">
          <SectionBody section={s} onChange={onChange} cases={cases} quotes={quotes} />
        </div>
      )}
    </div>
  );
}

const hint = <p className="mt-1.5 text-xs text-fg-subtle">Tom rad = nytt stycke. Rader som börjar med &ldquo;- &rdquo; blir en punktlista.</p>;

function SectionBody({ section: s, onChange, cases, quotes }: { section: OfferSection; onChange: (s: OfferSection) => void; cases: EditorCase[]; quotes: EditorQuote[] }) {
  switch (s.type) {
    case "kapitel":
      return <input value={s.lead} onChange={(e) => onChange({ ...s, lead: e.target.value })} placeholder="Ingress under rubriken (valfri)" className="w-full rounded-lg bg-white/10 px-3 py-2 text-sm text-white ring-1 ring-inset ring-white/15 placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-lilac-300" />;
    case "text":
    case "om-oss":
    case "villkor":
    case "nasta-steg":
      return (
        <div>
          <textarea value={s.body} onChange={(e) => onChange({ ...s, body: e.target.value })} rows={Math.min(16, Math.max(4, s.body.split("\n").length + 1))} className={`${input} resize-y leading-relaxed`} />
          {hint}
        </div>
      );
    case "priser":
      return (
        <div>
          <div className="mb-3 inline-flex rounded-full bg-surface-sunken p-0.5 ring-1 ring-line">
            {[
              ["engang", "Engångskostnad"],
              ["manad", "Per månad"],
            ].map(([v, l]) => (
              <button key={v} type="button" onClick={() => onChange({ ...s, recurring: v as "engang" | "manad" })} className={`rounded-full px-3 py-1 text-xs font-medium ${s.recurring === v ? "bg-fg text-canvas" : "text-fg-muted"}`}>
                {l}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            <div className="hidden grid-cols-[1fr_1fr_4rem_4rem_6rem_2rem] gap-2 px-1 text-[11px] font-semibold uppercase tracking-label text-fg-subtle sm:grid">
              <span>Vad</span>
              <span>Detaljer</span>
              <span>Antal</span>
              <span>Enhet</span>
              <span>Á-pris</span>
              <span />
            </div>
            {s.rows.map((r) => {
              const upd = (patch: Partial<typeof r>) => onChange({ ...s, rows: s.rows.map((x) => (x.id === r.id ? { ...x, ...patch } : x)) });
              return (
                <div key={r.id} className="grid grid-cols-2 gap-2 rounded-xl bg-surface-sunken p-2 sm:grid-cols-[1fr_1fr_4rem_4rem_6rem_2rem] sm:bg-transparent sm:p-0">
                  <input value={r.name} onChange={(e) => upd({ name: e.target.value })} placeholder="T.ex. Startsida" aria-label="Vad" className={`${input} col-span-2 sm:col-span-1`} />
                  <input value={r.detail} onChange={(e) => upd({ detail: e.target.value })} placeholder="Valfritt" aria-label="Detaljer" className={`${input} col-span-2 sm:col-span-1`} />
                  <input inputMode="decimal" value={r.qty} onChange={(e) => upd({ qty: Number(e.target.value.replace(",", ".")) || 0 })} aria-label="Antal" className={input} />
                  <input value={r.unit} onChange={(e) => upd({ unit: e.target.value })} aria-label="Enhet" className={input} />
                  <input inputMode="numeric" value={r.price || ""} onChange={(e) => upd({ price: Number(e.target.value.replace(/[^\d]/g, "")) || 0 })} placeholder="0" aria-label="Á-pris" className={`${input} text-right`} />
                  <button type="button" onClick={() => onChange({ ...s, rows: s.rows.filter((x) => x.id !== r.id) })} aria-label="Ta bort raden" className="flex items-center justify-center rounded-lg text-fg-subtle hover:text-red-700">
                    <X size={15} />
                  </button>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-between">
            <button type="button" onClick={() => onChange({ ...s, rows: [...s.rows, { id: uid(), name: "", detail: "", qty: 1, unit: s.recurring === "manad" ? "mån" : "st", price: 0 }] })} className="inline-flex items-center gap-1 text-sm font-medium text-primary">
              <Plus size={15} />
              Lägg till rad
            </button>
            <span className="font-display font-semibold text-fg">
              {money(sectionSum(s))}
              {s.recurring === "manad" ? "/mån" : ""}
            </span>
          </div>
          <input value={s.note ?? ""} onChange={(e) => onChange({ ...s, note: e.target.value })} placeholder="Notering under tabellen (valfri), t.ex. Exklusive licenser" className={`${input} mt-3`} />
        </div>
      );
    case "tidsplan":
      return (
        <div className="space-y-2">
          {s.steps.map((step, i) => {
            const upd = (patch: Partial<typeof step>) => onChange({ ...s, steps: s.steps.map((x) => (x.id === step.id ? { ...x, ...patch } : x)) });
            return (
              <div key={step.id} className="grid grid-cols-[2rem_minmax(0,1fr)_2rem] gap-2 rounded-xl bg-surface-sunken p-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-pine-100 font-display text-sm font-semibold text-pine-800">{i + 1}</span>
                <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-2 sm:grid-cols-[minmax(0,1fr)_8rem]">
                  <input value={step.title} onChange={(e) => upd({ title: e.target.value })} placeholder="Steg" aria-label="Steg" className={input} />
                  <input value={step.when} onChange={(e) => upd({ when: e.target.value })} placeholder="Vecka 1" aria-label="När" className={input} />
                </div>
                <button type="button" onClick={() => onChange({ ...s, steps: s.steps.filter((x) => x.id !== step.id) })} aria-label="Ta bort steget" className="flex items-center justify-center text-fg-subtle hover:text-red-700">
                  <X size={15} />
                </button>
                <textarea value={step.text} onChange={(e) => upd({ text: e.target.value })} rows={2} placeholder="Vad händer i det här steget?" aria-label="Beskrivning" className={`${input} col-span-2 col-start-2 resize-y`} />
              </div>
            );
          })}
          <button type="button" onClick={() => onChange({ ...s, steps: [...s.steps, { id: uid(), title: "", when: "", text: "" }] })} className="inline-flex items-center gap-1 text-sm font-medium text-primary">
            <Plus size={15} />
            Lägg till steg
          </button>
        </div>
      );
    case "tillval":
      return (
        <div className="space-y-2">
          {s.items.map((item) => {
            const upd = (patch: Partial<typeof item>) => onChange({ ...s, items: s.items.map((x) => (x.id === item.id ? { ...x, ...patch } : x)) });
            return (
              <div key={item.id} className="grid grid-cols-2 gap-2 rounded-xl bg-surface-sunken p-2 sm:grid-cols-[1fr_1fr_6rem_7rem_2rem] sm:bg-transparent sm:p-0">
                <input value={item.name} onChange={(e) => upd({ name: e.target.value })} placeholder="T.ex. Nyhetsbrev" aria-label="Tillval" className={`${input} col-span-2 sm:col-span-1`} />
                <input value={item.detail} onChange={(e) => upd({ detail: e.target.value })} placeholder="Valfritt" aria-label="Detaljer" className={`${input} col-span-2 sm:col-span-1`} />
                <input inputMode="numeric" value={item.price || ""} onChange={(e) => upd({ price: Number(e.target.value.replace(/[^\d]/g, "")) || 0 })} placeholder="0" aria-label="Pris" className={`${input} text-right`} />
                <select value={item.recurring} onChange={(e) => upd({ recurring: e.target.value as "engang" | "manad" })} aria-label="Engång eller per månad" className={input}>
                  <option value="engang">engång</option>
                  <option value="manad">per månad</option>
                </select>
                <button type="button" onClick={() => onChange({ ...s, items: s.items.filter((x) => x.id !== item.id) })} aria-label="Ta bort tillvalet" className="flex items-center justify-center text-fg-subtle hover:text-red-700">
                  <X size={15} />
                </button>
              </div>
            );
          })}
          <button type="button" onClick={() => onChange({ ...s, items: [...s.items, { id: uid(), name: "", detail: "", price: 0, recurring: "engang" }] })} className="inline-flex items-center gap-1 text-sm font-medium text-primary">
            <Plus size={15} />
            Lägg till tillval
          </button>
          <p className="text-xs text-fg-subtle">Kunden kryssar själv i tillvalen när offerten godkänns, och totalen räknas om.</p>
        </div>
      );
    case "nyckeltal":
      return (
        <div className="space-y-2">
          {s.items.map((it) => {
            const upd = (patch: Partial<typeof it>) => onChange({ ...s, items: s.items.map((x) => (x.id === it.id ? { ...x, ...patch } : x)) });
            return (
              <div key={it.id} className="grid grid-cols-[8rem_1fr_2rem] gap-2">
                <input value={it.value} onChange={(e) => upd({ value: e.target.value })} placeholder="7 veckor" aria-label="Värde" className={`${input} font-display font-semibold`} />
                <input value={it.label} onChange={(e) => upd({ label: e.target.value })} placeholder="från start till lansering" aria-label="Förklaring" className={input} />
                <button type="button" onClick={() => onChange({ ...s, items: s.items.filter((x) => x.id !== it.id) })} aria-label="Ta bort" className="flex items-center justify-center text-fg-subtle hover:text-red-700">
                  <X size={15} />
                </button>
              </div>
            );
          })}
          {s.items.length < 4 && (
            <button type="button" onClick={() => onChange({ ...s, items: [...s.items, { id: uid(), value: "", label: "" }] })} className="inline-flex items-center gap-1 text-sm font-medium text-primary">
              <Plus size={15} />
              Lägg till nyckeltal
            </button>
          )}
        </div>
      );
    case "case":
      return (
        <div>
          <p className="mb-2 text-sm text-fg-muted">Välj upp till tre case. De sparas i offerten som de ser ut nu.</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {cases.map((c) => {
              const on = s.cases.some((x) => x.slug === c.slug);
              return (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => onChange({ ...s, cases: on ? s.cases.filter((x) => x.slug !== c.slug) : s.cases.length < 3 ? [...s.cases, c] : s.cases })}
                  className={`overflow-hidden rounded-xl text-left ring-1 ${on ? "ring-2 ring-primary" : "ring-line hover:ring-line-strong"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- förhandsvisning */}
                  {c.image && <img src={c.image} alt="" className="aspect-[16/9] w-full object-cover" />}
                  <span className="block p-2.5">
                    <span className="block text-sm font-medium text-fg">{c.client || c.title}</span>
                    <span className="line-clamp-1 block text-xs text-fg-muted">{c.title}</span>
                  </span>
                </button>
              );
            })}
            {cases.length === 0 && <p className="text-sm text-fg-muted">Inga case hittades. Lägg till under Kundcase.</p>}
          </div>
        </div>
      );
    case "citat":
      return (
        <div className="space-y-2">
          {quotes.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {quotes.map((q) => (
                <button key={q.name} type="button" onClick={() => onChange({ ...s, ...q })} className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ${s.name === q.name ? "bg-fg text-canvas ring-fg" : "bg-surface text-fg-muted ring-line hover:text-fg"}`}>
                  {q.name}
                </button>
              ))}
            </div>
          )}
          <textarea value={s.quote} onChange={(e) => onChange({ ...s, quote: e.target.value })} rows={3} placeholder="Vad kunden säger" className={`${input} resize-y`} />
          <div className="grid gap-2 sm:grid-cols-2">
            <input value={s.name} onChange={(e) => onChange({ ...s, name: e.target.value })} placeholder="Namn" className={input} />
            <input value={s.role} onChange={(e) => onChange({ ...s, role: e.target.value })} placeholder="Roll och företag" className={input} />
          </div>
        </div>
      );
    case "bild": {
      const pics = [...new Set(cases.map((c) => c.image).filter(Boolean))];
      return (
        <div className="space-y-2">
          {s.url ? (
            // eslint-disable-next-line @next/next/no-img-element -- förhandsvisning
            <img src={s.url} alt="" className="max-h-56 w-full rounded-xl object-cover ring-1 ring-line" />
          ) : null}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {pics.map((src) => (
              <button key={src} type="button" onClick={() => onChange({ ...s, url: src })} className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg ring-1 ${s.url === src ? "ring-2 ring-primary" : "ring-line"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- förhandsvisning */}
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
          <input value={pics.includes(s.url) ? "" : s.url} onChange={(e) => onChange({ ...s, url: e.target.value })} placeholder="…eller klistra in en bildlänk (https://…)" className={input} />
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <input value={s.caption} onChange={(e) => onChange({ ...s, caption: e.target.value })} placeholder="Bildtext (valfri)" className={input} />
            <div className="inline-flex rounded-full bg-surface-sunken p-0.5 ring-1 ring-line">
              {[
                ["stor", "Full bredd"],
                ["medel", "Mindre"],
              ].map(([v, l]) => (
                <button key={v} type="button" onClick={() => onChange({ ...s, size: v as "stor" | "medel" })} className={`rounded-full px-3 py-1 text-xs font-medium ${s.size === v ? "bg-fg text-canvas" : "text-fg-muted"}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }
    default:
      return null;
  }
}
