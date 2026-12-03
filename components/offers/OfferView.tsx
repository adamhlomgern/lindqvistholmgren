"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { ArrowRight, CalendarClock, Check, CheckCircle2, Download, Loader2, Mail, Phone, Quote, XCircle } from "lucide-react";
import { respondToOffer } from "@/lib/actions/offers";
import { contactInfo } from "@/lib/data/site-info";
import { chapters, contactAvatars as avatars, isExpired, money, offerTotals, sectionSum, textBlocks, VAT, type Offer, type OfferSection } from "@/lib/offers/model";

function Text({ body }: { body: string }) {
  return (
    <div className="space-y-3 text-[15px] leading-relaxed text-fg-muted">
      {textBlocks(body).map((b, i) =>
        b.kind === "p" ? (
          <p key={i}>{b.text}</p>
        ) : (
          <ul key={i} className="space-y-1.5">
            {b.items.map((item, j) => (
              <li key={j} className="flex gap-2.5">
                <Check size={16} className="mt-1 shrink-0 text-pine-700" />
                <span className="text-fg">{item}</span>
              </li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}

function SectionView({ section: s, number, selected, toggle, locked, exVat }: { section: OfferSection; number?: string; selected: string[]; toggle: (id: string) => void; locked: boolean; exVat: boolean }) {
  const heading = s.title ? <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-fg">{s.title}</h2> : null;
  switch (s.type) {
    case "sidbrytning":
      return null;
    case "kapitel":
      return (
        <section id={`kapitel-${number}`} className="scroll-mt-16 border-t border-line-strong pt-10 first:border-0 first:pt-0 print:break-before-page">
          <p className="font-display text-sm font-semibold tracking-label text-plum-700">{number}</p>
          <h2 className="mt-1 font-display text-3xl font-semibold leading-tight tracking-[-0.03em] text-fg sm:text-4xl">{s.title}</h2>
          {s.lead && <p className="mt-3 max-w-2xl text-lg leading-relaxed text-fg-muted">{s.lead}</p>}
        </section>
      );
    case "nyckeltal":
      return (
        <section className="break-inside-avoid">
          {heading}
          <dl className={`grid gap-3 ${heading ? "mt-4" : ""} ${s.items.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"} ${s.items.length === 4 ? "lg:grid-cols-4" : ""}`}>
            {s.items.map((it) => (
              <div key={it.id} className="rounded-2xl bg-pine-50 p-5 ring-1 ring-pine-100">
                <dt className="font-display text-3xl font-semibold tracking-[-0.02em] text-pine-900">{it.value}</dt>
                <dd className="mt-1 text-sm text-pine-800/80">{it.label}</dd>
              </div>
            ))}
          </dl>
        </section>
      );
    case "case":
      return (
        <section>
          {heading}
          <div className={`grid gap-4 ${heading ? "mt-4" : ""} ${s.cases.length > 1 ? "sm:grid-cols-2" : ""}`}>
            {s.cases.map((c) => (
              <a key={c.slug} href={`/projekt/${c.slug}`} target="_blank" rel="noreferrer" className="group break-inside-avoid overflow-hidden rounded-3xl bg-surface ring-1 ring-line hover:ring-line-strong">
                {c.image && (
                  // eslint-disable-next-line @next/next/no-img-element -- bild sparad i offerten
                  <img src={c.image} alt="" className="aspect-[16/9] w-full object-cover" />
                )}
                <div className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-label text-fg-subtle">{c.client}</p>
                  <p className="mt-1 font-display text-lg font-semibold leading-snug text-fg">{c.title}</p>
                  {c.summary && <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-fg-muted">{c.summary}</p>}
                  {c.stats.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
                      {c.stats.map((st) => (
                        <p key={st.label} className="text-sm">
                          <span className="font-display font-semibold text-pine-800">{st.value}</span> <span className="text-fg-muted">{st.label}</span>
                        </p>
                      ))}
                    </div>
                  )}
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary print:hidden">
                    Se caset <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </section>
      );
    case "citat":
      return (
        <figure className="break-inside-avoid rounded-3xl bg-surface p-6 ring-1 ring-line sm:p-8">
          {heading && <div className="mb-3">{heading}</div>}
          <Quote size={28} className="text-lilac-400" aria-hidden />
          <blockquote className="mt-3 font-display text-xl leading-snug tracking-[-0.01em] text-fg sm:text-2xl">{s.quote}</blockquote>
          <figcaption className="mt-5 flex items-center gap-3">
            {s.avatar && (
              // eslint-disable-next-line @next/next/no-img-element -- bild sparad i offerten
              <img src={s.avatar} alt="" className="h-11 w-11 rounded-full object-cover" />
            )}
            <span>
              <span className="block font-medium text-fg">{s.name}</span>
              <span className="block text-sm text-fg-muted">{s.role}</span>
            </span>
          </figcaption>
        </figure>
      );
    case "bild":
      if (!s.url) return null;
      return (
        <figure className={`break-inside-avoid ${s.size === "medel" ? "mx-auto max-w-xl" : ""}`}>
          {heading && <div className="mb-4">{heading}</div>}
          {/* eslint-disable-next-line @next/next/no-img-element -- bild sparad i offerten */}
          <img src={s.url} alt={s.caption || ""} className="w-full rounded-3xl object-cover ring-1 ring-line" />
          {s.caption && <figcaption className="mt-2 text-center text-sm text-fg-muted">{s.caption}</figcaption>}
        </figure>
      );
    case "nasta-steg":
      return (
        <section className="break-inside-avoid rounded-3xl bg-pine-900 p-6 text-white sm:p-8">
          {s.title && <h2 className="font-display text-2xl font-semibold tracking-[-0.02em]">{s.title}</h2>}
          <ol className="mt-4 space-y-3">
            {textBlocks(s.body)
              .flatMap((b) => (b.kind === "ul" ? b.items : [b.text]))
              .map((line, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 font-display text-sm font-semibold text-lilac-300">{i + 1}</span>
                  <span className="pt-0.5 leading-relaxed text-white/90">{line}</span>
                </li>
              ))}
          </ol>
        </section>
      );
    case "text":
    case "villkor":
      return (
        <section className="break-inside-avoid">
          {heading}
          <div className="mt-3">
            <Text body={s.body} />
          </div>
        </section>
      );
    case "om-oss":
      return (
        <section className="break-inside-avoid rounded-3xl bg-lilac-50 p-6 ring-1 ring-lilac-200 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex shrink-0">
              {["Ada", "Malin"].map((n, i) => (
                <span key={n} className={`relative h-16 w-16 overflow-hidden rounded-full ring-4 ring-lilac-50 ${i ? "-ml-4" : ""}`}>
                  <Image src={avatars[n]} alt={n} fill sizes="64px" className="object-cover" />
                </span>
              ))}
            </div>
            <div>
              {heading}
              <div className="mt-2">
                <Text body={s.body} />
              </div>
            </div>
          </div>
        </section>
      );
    case "tidsplan":
      return (
        <section className="break-inside-avoid">
          {heading}
          <ol className="mt-5 space-y-0">
            {s.steps.map((step, i) => (
              <li key={step.id} className="relative flex gap-4 pb-6 last:pb-0">
                {i < s.steps.length - 1 && <span className="absolute left-[15px] top-8 h-[calc(100%-2rem)] w-px bg-line-strong" aria-hidden />}
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pine-100 font-display text-sm font-semibold text-pine-800">{i + 1}</span>
                <div className="pt-0.5">
                  <p className="font-medium text-fg">
                    {step.title}
                    {step.when && <span className="ml-2 rounded-full bg-fg/[0.05] px-2 py-0.5 text-xs font-medium text-fg-muted">{step.when}</span>}
                  </p>
                  {step.text && <p className="mt-1 text-[15px] leading-relaxed text-fg-muted">{step.text}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      );
    case "priser":
      return (
        <section className="break-inside-avoid">
          {heading}
          <div className="mt-4 overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
            <table className="w-full text-[15px]">
              <tbody>
                {s.rows.map((r) => (
                  <tr key={r.id} className="border-b border-line last:border-0">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-fg">{r.name}</p>
                      {r.detail && <p className="text-sm text-fg-muted">{r.detail}</p>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-right text-sm text-fg-muted">{Number(r.qty) !== 1 ? `${r.qty} ${r.unit} × ${money(r.price)}` : ""}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-medium tabular-nums text-fg">
                      {money((Number(r.qty) || 0) * (Number(r.price) || 0))}
                      {s.recurring === "manad" && <span className="text-sm font-normal text-fg-muted">/mån</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-surface-sunken">
                  <td className="px-5 py-3 text-sm font-semibold text-fg" colSpan={2}>
                    Summa{exVat ? " ex. moms" : ""}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right font-display text-lg font-semibold tabular-nums text-fg">
                    {money(sectionSum(s))}
                    {s.recurring === "manad" && <span className="text-sm font-normal text-fg-muted">/mån</span>}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          {s.note && <p className="mt-2 text-sm text-fg-muted">{s.note}</p>}
        </section>
      );
    case "tillval":
      return (
        <section className="break-inside-avoid">
          {heading}
          <p className="mt-1 text-sm text-fg-muted">{locked ? "Valda tillval är markerade." : "Kryssa i det ni vill ha med, så räknas det in i totalen."}</p>
          <ul className="mt-4 grid gap-2.5">
            {s.items.map((item) => {
              const on = selected.includes(item.id);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => toggle(item.id)}
                    aria-pressed={on}
                    className={`flex h-full w-full items-start gap-3 rounded-2xl p-4 text-left ring-1 transition-colors ${on ? "bg-pine-50 ring-pine-300" : "bg-surface ring-line hover:ring-line-strong"} disabled:cursor-default`}
                  >
                    <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${on ? "bg-pine-700 text-white" : "ring-1 ring-line-strong"}`}>{on && <Check size={13} strokeWidth={3} />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-fg">{item.name}</span>
                      {item.detail && <span className="block text-sm text-fg-muted">{item.detail}</span>}
                    </span>
                    <span className="shrink-0 font-medium tabular-nums text-fg">
                      +{money(item.price)}
                      {item.recurring === "manad" && <span className="text-sm font-normal text-fg-muted">/mån</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      );
  }
}

// Offerten som kunden ser: ett dokument med försättsblad, blocken i den
// ordning de lagts upp, en summering som räknar med valda tillval, och
// godkänn/tacka nej. PDF:en (samma innehåll, egen layout) laddas ner från
// /offert/[token]/pdf.
export function OfferView({ offer, preview = false }: { offer: Offer; preview?: boolean }) {
  const answered = offer.status === "godkand" || offer.status === "nekad";
  const expired = isExpired(offer);
  const [selected, setSelected] = useState<string[]>(offer.acceptedOptions ?? []);
  const [mode, setMode] = useState<"idle" | "accept" | "decline">("idle");
  const [name, setName] = useState("");
  const [agree, setAgree] = useState(false);
  const [reason, setReason] = useState("");
  const [done, setDone] = useState<null | "accepted" | "declined">(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const locked = answered || Boolean(done) || preview;
  const { oneTime, monthly } = offerTotals(offer.sections, selected);
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const contact = offer.contactPerson && avatars[offer.contactPerson.split(" ")[0]] ? offer.contactPerson.split(" ")[0] : null;
  const toc = chapters(offer.sections);
  const chapterNo = new Map(toc.map((c) => [c.id, c.number]));
  const pdfHref = `/offert/${offer.token}/pdf${selected.length && !answered ? `?tillval=${selected.join(",")}` : ""}`;
  const date = new Date(offer.sentAt ?? offer.createdAt).toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric" });

  function submit(accept: boolean) {
    setError(null);
    start(async () => {
      const r = await respondToOffer(offer.token, accept ? { accept: true, name, options: selected } : { accept: false, reason });
      if (r.error) setError(r.error);
      else setDone(accept ? "accepted" : "declined");
    });
  }

  const status = done === "accepted" || offer.status === "godkand" ? "godkand" : done === "declined" || offer.status === "nekad" ? "nekad" : null;

  return (
    <div className="min-h-screen bg-canvas print:bg-white">
      {preview && <div className="sticky top-0 z-30 bg-amber-100 px-4 py-2 text-center text-sm font-medium text-amber-900 print:hidden">Förhandsvisning. Så här ser kunden offerten. Inget registreras när ni tittar.</div>}
      <header className="tone-pine print:bg-[#06301f]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Image src="/images/email/logo-on-dark.png" alt="Lindqvist / Holmgren" width={137} height={48} className="h-9 w-auto" priority />
          <div className="flex items-center gap-2 print:hidden">
            <a href={pdfHref} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-sm font-medium backdrop-blur hover:bg-white/15">
              <Download size={15} />
              Ladda ner PDF
            </a>
          </div>
        </div>
        <div className={`mx-auto max-w-5xl px-5 pb-12 pt-6 sm:px-8 sm:pb-16 ${offer.coverImage ? "grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12" : ""}`}>
          {offer.coverImage && (
            // eslint-disable-next-line @next/next/no-img-element -- försättsbild vald i offerten
            <img src={offer.coverImage} alt="" className="aspect-[4/3] w-full rounded-3xl object-cover shadow-pop ring-1 ring-white/10 lg:order-2" />
          )}
          <div className="min-w-0">
            <p className="text-sm text-fg-muted">
              Offert {offer.number} · {date}
            </p>
            <h1 className="mt-2 max-w-3xl font-display text-4xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-5xl">{offer.title}</h1>
            <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-xs uppercase tracking-label text-fg-muted">Till</p>
                <p className="mt-1 text-lg font-medium">{offer.customerCompany || offer.customerName}</p>
                {offer.customerCompany && offer.customerName && <p className="text-fg-muted">{offer.customerName}</p>}
              </div>
              {offer.contactPerson && (
                <div className="flex items-center gap-3">
                  {contact && (
                    <span className="relative h-11 w-11 overflow-hidden rounded-full ring-2 ring-white/20">
                      <Image src={avatars[contact]} alt={contact} fill sizes="44px" className="object-cover" />
                    </span>
                  )}
                  <div>
                    <p className="text-xs uppercase tracking-label text-fg-muted">Er kontakt</p>
                    <p className="font-medium">{offer.contactPerson}, Lindqvist / Holmgren</p>
                  </div>
                </div>
              )}
              {offer.validUntil && (
                <p className={`flex items-center gap-1.5 text-sm ${expired ? "text-amber-300" : "text-fg-muted"}`}>
                  <CalendarClock size={15} />
                  {expired ? "Giltighetstiden har gått ut" : `Giltig till ${new Date(offer.validUntil).toLocaleDateString("sv-SE", { day: "numeric", month: "long" })}`}
                </p>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-12 print:block print:py-8">
        <div className="min-w-0 space-y-12">
          {offer.intro && (
            <div className="text-lg leading-relaxed text-fg">
              <Text body={offer.intro} />
            </div>
          )}
          {toc.length >= 3 && (
            <nav aria-label="Innehåll" className="rounded-3xl bg-surface p-6 ring-1 ring-line">
              <p className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Innehåll</p>
              <ol className="mt-3 grid gap-x-8 sm:grid-cols-2">
                {toc.map((c) => (
                  <li key={c.id}>
                    <a href={`#kapitel-${c.number}`} className="flex items-baseline gap-3 border-b border-line py-2.5 text-fg hover:text-primary">
                      <span className="font-display text-sm font-semibold text-plum-700">{c.number}</span>
                      <span className="font-medium">{c.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          {offer.sections.map((s) => (
            <SectionView key={s.id} section={s} number={chapterNo.get(s.id)} selected={selected} toggle={toggle} locked={locked} exVat={offer.pricesExVat} />
          ))}
        </div>

        <aside id="godkann" className="scroll-mt-6 print:mt-10 print:break-inside-avoid">
          <div className="space-y-4 lg:sticky lg:top-8">
            <div className="overflow-hidden rounded-3xl bg-surface shadow-card ring-1 ring-line">
              <div className="space-y-3 p-6">
                <p className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Totalt</p>
                {oneTime > 0 && (
                  <div>
                    <p className="font-display text-3xl font-semibold tracking-[-0.02em] text-fg">{money(oneTime)}</p>
                    <p className="text-sm text-fg-muted">
                      engångskostnad
                      {offer.pricesExVat ? ` ex. moms (${money(oneTime * (1 + VAT))} inkl.)` : " inkl. moms"}
                    </p>
                  </div>
                )}
                {monthly > 0 && (
                  <div>
                    <p className="font-display text-2xl font-semibold tracking-[-0.02em] text-fg">
                      {oneTime > 0 && "+ "}
                      {money(monthly)}
                      <span className="text-base font-normal text-fg-muted">/mån</span>
                    </p>
                    <p className="text-sm text-fg-muted">{offer.pricesExVat ? `ex. moms (${money(monthly * (1 + VAT))} inkl.)` : "inkl. moms"}</p>
                  </div>
                )}
                {oneTime === 0 && monthly === 0 && <p className="text-fg-muted">Priset fylls i av oss.</p>}
              </div>

              <div className="border-t border-line bg-surface-sunken p-6 print:hidden">
                {status === "godkand" ? (
                  <p className="flex items-start gap-2 font-medium text-pine-800">
                    <CheckCircle2 size={20} className="shrink-0" />
                    <span>
                      Godkänd
                      {offer.acceptedBy || name ? ` av ${offer.acceptedBy || name}` : ""}. Tack! Vi hör av oss om nästa steg.
                    </span>
                  </p>
                ) : status === "nekad" ? (
                  <p className="flex items-start gap-2 text-fg-muted">
                    <XCircle size={20} className="shrink-0" />
                    Ni har tackat nej. Tack för att ni hörde av er, och hör av er om ni ändrar er.
                  </p>
                ) : preview ? (
                  <p className="text-sm text-fg-muted">Här kan kunden godkänna eller tacka nej.</p>
                ) : mode === "accept" ? (
                  <div className="space-y-3">
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ert namn"
                      aria-label="Ert namn"
                      className="h-11 w-full rounded-xl bg-surface px-3.5 text-sm ring-1 ring-inset ring-line-strong focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <label className="flex items-start gap-2.5 text-sm text-fg">
                      <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--color-primary)]" />
                      Jag godkänner offerten
                      {selected.length ? " med valda tillval" : ""} och villkoren, och har rätt att göra det för {offer.customerCompany || "företaget"}.
                    </label>
                    <button
                      type="button"
                      disabled={!agree || name.trim().length < 2 || pending}
                      onClick={() => submit(true)}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50"
                    >
                      {pending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                      Godkänn offerten
                    </button>
                    <button type="button" onClick={() => setMode("idle")} className="w-full text-sm text-fg-muted hover:text-fg">
                      Avbryt
                    </button>
                  </div>
                ) : mode === "decline" ? (
                  <div className="space-y-3">
                    <textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      rows={3}
                      placeholder="Vill ni berätta varför? (valfritt)"
                      className="w-full resize-none rounded-xl bg-surface px-3.5 py-2.5 text-sm ring-1 ring-inset ring-line-strong focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => submit(false)}
                      className="inline-flex h-10 w-full items-center justify-center rounded-full bg-fg text-sm font-medium text-canvas disabled:opacity-50"
                    >
                      Tacka nej
                    </button>
                    <button type="button" onClick={() => setMode("idle")} className="w-full text-sm text-fg-muted hover:text-fg">
                      Avbryt
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setMode("accept")}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-semibold text-on-primary hover:bg-primary-hover"
                    >
                      <Check size={16} />
                      Godkänn offerten
                    </button>
                    <button type="button" onClick={() => setMode("decline")} className="w-full py-1.5 text-sm text-fg-muted hover:text-fg">
                      Tacka nej
                    </button>
                  </div>
                )}
                {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
              </div>
            </div>

            <div className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line print:hidden">
              <p className="font-medium text-fg">Frågor om offerten?</p>
              <p className="mt-1 text-sm text-fg-muted">
                Ring eller mejla
                {offer.contactPerson ? ` ${offer.contactPerson}` : " oss"} direkt.
              </p>
              <div className="mt-3 flex flex-col gap-2 text-sm">
                <a href={contactInfo.phoneHref} className="flex items-center gap-2 text-fg hover:underline">
                  <Phone size={15} className="text-pine-700" />
                  {contactInfo.phone}
                </a>
                <a href={`mailto:${contactInfo.email}?subject=${encodeURIComponent(`Fråga om offert ${offer.number}`)}`} className="flex items-center gap-2 text-fg hover:underline">
                  <Mail size={15} className="text-pine-700" />
                  {contactInfo.email}
                </a>
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* Mobil: summa och godkänn alltid nära till hands. */}
      {!status && !preview && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden print:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-lg font-semibold leading-tight text-fg">
                {money(oneTime || monthly)}
                {!oneTime && monthly ? "/mån" : ""}
              </p>
              <p className="truncate text-xs text-fg-muted">
                {oneTime && monthly ? `+ ${money(monthly)}/mån · ` : ""}
                {offer.pricesExVat ? "ex. moms" : "inkl. moms"}
              </p>
            </div>
            <a href="#godkann" onClick={() => setMode("accept")} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-semibold text-on-primary">
              <Check size={16} />
              Godkänn
            </a>
          </div>
        </div>
      )}

      <footer className="border-t border-line pb-28 pt-8 text-center text-sm text-fg-subtle lg:pb-8">
        Lindqvist / Holmgren · {contactInfo.address}, Karlstad · {contactInfo.email} · Bankgiro 5455-4464
      </footer>
    </div>
  );
}
