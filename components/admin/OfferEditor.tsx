"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  Eye,
  GripVertical,
  Loader2,
  Lock,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { deleteOffer, duplicateOffer, markOfferSent, saveOffer, sendOffer, type OfferDraft } from "@/lib/actions/offers";
import {
  money,
  newSection,
  offerStatusLabels,
  offerStatusTone,
  offerTotals,
  sectionSum,
  sectionTypeLabels,
  uid,
  VAT,
  type Offer,
  type OfferSection,
  type SectionType,
} from "@/lib/offers/model";

const SITE = "https://lindqvistholmgren.se";

const input = "w-full rounded-lg bg-surface px-3 py-2 text-sm text-fg ring-1 ring-inset ring-line-strong placeholder:text-fg-subtle focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-surface-sunken disabled:text-fg-muted";

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-xs font-semibold uppercase tracking-label text-fg-subtle">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

// Offerteditorn: uppgifter överst, sedan block som läggs till, tas bort och
// dras i valfri ordning. Summan räknas medan man skriver. Ingenting skickas
// eller ändras någon annanstans förrän ni själva trycker.
export function OfferEditor({ offer }: { offer: Offer }) {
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
    sections: offer.sections,
  });
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [sendOpen, setSendOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const link = `${SITE}/offert/${offer.token}`;
  const allOptions = draft.sections.flatMap((s) => (s.type === "tillval" ? s.items.map((i) => i.id) : []));
  const base = offerTotals(draft.sections);
  const max = offerTotals(draft.sections, allOptions);

  function set<K extends keyof OfferDraft>(key: K, value: OfferDraft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
    setDirty(true);
  }
  function setSection(id: string, next: OfferSection) {
    set("sections", draft.sections.map((s) => (s.id === id ? next : s)));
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
    set(
      "sections",
      arrayMove(
        draft.sections,
        draft.sections.findIndex((s) => s.id === active.id),
        draft.sections.findIndex((s) => s.id === over.id),
      ),
    );
  }

  async function copyLink() {
    await navigator.clipboard.writeText(link).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div>
      {/* Verktygsrad */}
      <div className="sticky top-0 z-30 -mx-4 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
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
          {message && <span className={`text-sm ${message.kind === "ok" ? "text-pine-700" : "text-red-700"}`}>{message.text}</span>}
          {dirty && !pending && !message && <span className="text-xs text-fg-muted">Osparade ändringar</span>}
          <a href={`/offert/${offer.token}?forhandsvisning=1`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-2 text-sm font-medium text-fg ring-1 ring-line hover:ring-line-strong">
            <Eye size={15} />
            Förhandsgranska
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

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <fieldset disabled={locked} className="min-w-0 space-y-5">
          <div className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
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
                <input type="date" value={draft.validUntil ?? ""} onChange={(e) => set("validUntil", e.target.value || null)} className={input} />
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
            </div>
          </div>

          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDrag}>
            <SortableContext items={draft.sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
              <ol className="space-y-3">
                {draft.sections.map((s) => (
                  <SectionCard key={s.id} section={s} onChange={(next) => setSection(s.id, next)} onRemove={() => set("sections", draft.sections.filter((x) => x.id !== s.id))} />
                ))}
              </ol>
            </SortableContext>
          </DndContext>

          {!locked && (
            <div className="rounded-3xl border border-dashed border-line-strong p-5">
              <p className="text-sm font-semibold text-fg">Lägg till block</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {(Object.keys(sectionTypeLabels) as SectionType[]).map((t) => (
                  <button key={t} type="button" onClick={() => set("sections", [...draft.sections, newSection(t)])} className="flex items-start gap-2 rounded-xl bg-surface p-3 text-left ring-1 ring-line hover:ring-line-strong">
                    <Plus size={16} className="mt-0.5 shrink-0 text-primary" />
                    <span>
                      <span className="block text-sm font-medium text-fg">{sectionTypeLabels[t].label}</span>
                      <span className="block text-xs text-fg-muted">{sectionTypeLabels[t].hint}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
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

            <div className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line">
              <p className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Länk till kunden</p>
              <p className="mt-2 break-all text-sm text-fg-muted">{link}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={copyLink} className="inline-flex items-center gap-1.5 rounded-full bg-surface-sunken px-3 py-1.5 text-xs font-medium text-fg ring-1 ring-line">
                  {copied ? <Check size={13} className="text-pine-700" /> : <Copy size={13} />}
                  {copied ? "Kopierad" : "Kopiera"}
                </button>
                {offer.status === "utkast" && (
                  <button type="button" onClick={() => start(async () => void (await markOfferSent(offer.id)))} className="inline-flex items-center gap-1.5 rounded-full bg-surface-sunken px-3 py-1.5 text-xs font-medium text-fg ring-1 ring-line">
                    Markera som skickad
                  </button>
                )}
              </div>
              <p className="mt-2 text-xs text-fg-subtle">Kunden kan bara godkänna när offerten är skickad.</p>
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
                Duplicera
              </button>
              <button type="button" onClick={() => confirm("Ta bort offerten? Länken slutar fungera.") && start(async () => void (await deleteOffer(offer.id)))} className="flex items-center gap-1 text-fg-muted hover:text-red-700">
                <Trash2 size={14} />
                Ta bort
              </button>
            </div>
          </div>
        </aside>
      </div>

      {sendOpen && createPortal(<SendDialog offer={{ ...offer, ...draft }} onClose={() => setSendOpen(false)} />, document.body)}
    </div>
  );
}

function SendDialog({ offer, onClose }: { offer: Offer; onClose: () => void }) {
  const first = offer.customerName.split(" ")[0];
  const [text, setText] = useState(`Hej ${first || ""}!\n\nTack för ett trevligt samtal. Här kommer vårt förslag. Säg till om ni vill ändra något, så justerar vi.`.replace("Hej !", "Hej!"));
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
            <p className="mt-1 text-sm text-fg-muted">Kunden får ett mejl i er design med knappen &ldquo;Öppna offerten&rdquo;. Svar går till info@.</p>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} className={`${input} mt-4 resize-y`} />
            {!offer.customerEmail && <p className="mt-2 text-sm text-red-700">Fyll i kundens e-post och spara först.</p>}
            {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={onClose} className="rounded-full px-4 py-2 text-sm text-fg-muted hover:text-fg">
                Avbryt
              </button>
              <button
                type="button"
                disabled={!offer.customerEmail || state === "sending"}
                onClick={async () => {
                  setState("sending");
                  const r = await sendOffer(offer.id, text);
                  if (r.error) {
                    setError(r.error);
                    setState("idle");
                  } else setState("done");
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-on-primary disabled:opacity-50"
              >
                {state === "sending" ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                Skicka offerten
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function SectionCard({ section: s, onChange, onRemove }: { section: OfferSection; onChange: (s: OfferSection) => void; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: s.id });
  const [open, setOpen] = useState(true);
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`overflow-hidden rounded-3xl bg-surface shadow-card ring-1 ring-line ${isDragging ? "relative z-10 shadow-pop" : ""}`}>
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <button type="button" {...attributes} {...listeners} aria-label="Flytta blocket" className="cursor-grab touch-none text-fg-subtle hover:text-fg active:cursor-grabbing">
          <GripVertical size={17} />
        </button>
        <span className="shrink-0 rounded-full bg-lilac-100 px-2.5 py-0.5 text-[11px] font-semibold text-plum-800">{sectionTypeLabels[s.type].label}</span>
        <input value={s.title} onChange={(e) => onChange({ ...s, title: e.target.value })} aria-label="Blockets rubrik" className="min-w-0 flex-1 bg-transparent font-display text-base font-semibold text-fg focus:outline-none" />
        {s.type === "priser" && <span className="hidden text-sm tabular-nums text-fg-muted sm:inline">{money(sectionSum(s))}</span>}
        <button type="button" onClick={() => setOpen((v) => !v)} aria-label="Visa eller dölj" className="rounded-lg p-1.5 text-fg-muted hover:bg-fg/5">
          <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        <button type="button" onClick={() => confirm(`Ta bort blocket "${s.title}"?`) && onRemove()} aria-label="Ta bort blocket" className="rounded-lg p-1.5 text-fg-muted hover:bg-red-50 hover:text-red-700">
          <Trash2 size={15} />
        </button>
      </div>
      {open && <div className="p-4 sm:p-5">{<SectionBody section={s} onChange={onChange} />}</div>}
    </li>
  );
}

function SectionBody({ section: s, onChange }: { section: OfferSection; onChange: (s: OfferSection) => void }) {
  if (s.type === "text" || s.type === "om-oss" || s.type === "villkor")
    return (
      <div>
        <textarea value={s.body} onChange={(e) => onChange({ ...s, body: e.target.value })} rows={Math.min(14, Math.max(4, s.body.split("\n").length + 1))} className={`${input} resize-y leading-relaxed`} />
        <p className="mt-1.5 text-xs text-fg-subtle">Tom rad = nytt stycke. Rader som börjar med &ldquo;- &rdquo; blir en lista med bockar.</p>
      </div>
    );

  if (s.type === "priser")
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
      </div>
    );

  if (s.type === "tidsplan")
    return (
      <div className="space-y-2">
        {s.steps.map((step, i) => {
          const upd = (patch: Partial<typeof step>) => onChange({ ...s, steps: s.steps.map((x) => (x.id === step.id ? { ...x, ...patch } : x)) });
          return (
            <div key={step.id} className="grid gap-2 rounded-xl bg-surface-sunken p-3 sm:grid-cols-[2rem_1fr_8rem_2rem]">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-pine-100 font-display text-sm font-semibold text-pine-800">{i + 1}</span>
              <input value={step.title} onChange={(e) => upd({ title: e.target.value })} placeholder="Steg" aria-label="Steg" className={input} />
              <input value={step.when} onChange={(e) => upd({ when: e.target.value })} placeholder="Vecka 1" aria-label="När" className={input} />
              <button type="button" onClick={() => onChange({ ...s, steps: s.steps.filter((x) => x.id !== step.id) })} aria-label="Ta bort steget" className="flex items-center justify-center text-fg-subtle hover:text-red-700">
                <X size={15} />
              </button>
              <textarea value={step.text} onChange={(e) => upd({ text: e.target.value })} rows={2} placeholder="Vad händer i det här steget?" aria-label="Beskrivning" className={`${input} resize-y sm:col-span-3 sm:col-start-2`} />
            </div>
          );
        })}
        <button type="button" onClick={() => onChange({ ...s, steps: [...s.steps, { id: uid(), title: "", when: "", text: "" }] })} className="inline-flex items-center gap-1 text-sm font-medium text-primary">
          <Plus size={15} />
          Lägg till steg
        </button>
      </div>
    );

  // tillval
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
}
