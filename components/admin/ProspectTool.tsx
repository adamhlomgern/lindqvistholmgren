"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Loader2,
  Mail,
  Play,
  Search,
  Send,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { prospectStatusLabels, prospectStatuses, type Prospect, type ProspectStatus } from "@/lib/prospects/types";
import { prospectEmail, type ReportDelivery } from "@/lib/prospects/email";
import { deleteProspect, prospectToInquiry, sendProspectEmail, updateProspect } from "@/lib/actions/prospects";
import { actionPlan } from "@/lib/site-audit/analyze";
import { scoreTone } from "@/components/tools/audit/ui";

const SITE = "https://lindqvistholmgren.se";
const statusTone: Record<ProspectStatus, string> = {
  ny: "bg-lilac-100 text-plum-800",
  kontaktad: "bg-amber-100 text-amber-800",
  svarat: "bg-blue-100 text-blue-800",
  kund: "bg-pine-100 text-pine-800",
  nej: "bg-ink-100 text-ink-700",
};

type Job = { url: string; state: "kö" | "kör" | "klar" | "fel"; error?: string };

// Utskick: klistra in sajter, kör Hemsidekollen på alla, och skicka ett
// personligt mejl med rapporten som länk, PDF eller båda. Skicka direkt
// härifrån eller från ert eget mejlprogram; inget går iväg automatiskt.
// Med länk syns det när företaget öppnat rapporten.
export function ProspectTool({ initial, loadError }: { initial: Prospect[]; loadError: string | null }) {
  const [prospects, setProspects] = useState(initial);
  const [input, setInput] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [running, setRunning] = useState(false);
  const [filter, setFilter] = useState<ProspectStatus | "alla">("alla");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [sender, setSender] = useState<"Ada" | "Malin">("Ada");

  async function runAll() {
    const urls = [...new Set(input.split(/[\n,;\s]+/).map((u) => u.trim()).filter((u) => /\.[a-z]{2,}/i.test(u)))].slice(0, 40);
    if (!urls.length) return;
    setRunning(true);
    setJobs(urls.map((url) => ({ url, state: "kö" })));
    let i = 0;
    // Två åt gången: snabbt nog, men belastar inte sajterna eller servern.
    const worker = async () => {
      while (i < urls.length) {
        const idx = i++;
        setJobs((js) => js.map((j, k) => (k === idx ? { ...j, state: "kör" } : j)));
        try {
          const response = await fetch("/api/admin/utskick", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: urls[idx] }) });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(data.error ?? "Något gick fel.");
          const p = data.prospect as Prospect;
          setProspects((ps) => [p, ...ps.filter((x) => x.id !== p.id)]);
          setJobs((js) => js.map((j, k) => (k === idx ? { ...j, state: "klar" } : j)));
        } catch (e) {
          setJobs((js) => js.map((j, k) => (k === idx ? { ...j, state: "fel", error: e instanceof Error ? e.message : "Fel" } : j)));
        }
      }
    };
    await Promise.all([worker(), worker()]);
    setRunning(false);
    setInput("");
  }

  const q = query.trim().toLowerCase();
  const visible = prospects
    .filter((p) => (filter === "alla" || p.status === filter) && (!q || `${p.host} ${p.company} ${p.email}`.toLowerCase().includes(q)))
    .sort((a, b) => (a.status === "ny" && b.status === "ny" ? (a.score ?? 100) - (b.score ?? 100) : 0));
  const counts = Object.fromEntries(prospectStatuses.map((s) => [s, prospects.filter((p) => p.status === s).length])) as Record<ProspectStatus, number>;
  const opened = prospects.filter((p) => p.viewedAt).length;
  const selected = prospects.find((p) => p.id === openId) ?? null;

  function patchLocal(id: string, patch: Partial<Prospect>) {
    setProspects((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  return (
    <div>
      {loadError && (
        <p className="mb-4 flex items-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <AlertTriangle size={16} />
          {loadError}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line sm:p-6">
          <p className="font-display text-lg font-semibold text-fg">1. Klistra in sajter</p>
          <p className="mt-0.5 text-sm text-fg-muted">En adress per rad, upp till 40 åt gången. Tips: lokala företag med gamla eller långsamma sajter.</p>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={5}
            placeholder={"bergsbygg.se\nsalongklippet.se\nrestaurangtorget.se"}
            className="mt-3 w-full resize-y rounded-xl bg-surface-sunken px-4 py-3 font-mono text-sm text-fg ring-1 ring-inset ring-line-strong focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-xs text-fg-subtle">Varje kontroll tar 5–15 sekunder. Sidan kan vara öppen under tiden.</p>
            <button
              type="button"
              onClick={runAll}
              disabled={running || !input.trim()}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50"
            >
              {running ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
              Kör Hemsidekollen
            </button>
          </div>
          {jobs.length > 0 && (
            <ul className="mt-4 grid gap-1.5 sm:grid-cols-2">
              {jobs.map((j) => (
                <li key={j.url} className="flex items-center gap-2 rounded-lg bg-surface-sunken px-3 py-2 text-sm">
                  {j.state === "kör" ? (
                    <Loader2 size={14} className="animate-spin text-primary" />
                  ) : j.state === "klar" ? (
                    <Check size={14} className="text-pine-700" />
                  ) : j.state === "fel" ? (
                    <X size={14} className="text-red-700" />
                  ) : (
                    <span className="h-3.5 w-3.5 rounded-full ring-1 ring-line-strong" />
                  )}
                  <span className="min-w-0 flex-1 truncate text-fg">{j.url}</span>
                  {j.error && <span className="truncate text-xs text-red-700" title={j.error}>{j.error}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="tone-pine rounded-3xl p-5 sm:p-6">
          <p className="font-display text-lg font-semibold">2. Skicka personligt</p>
          <p className="mt-1 text-sm text-fg-muted">
            Klicka på ett företag för ett färdigt mejl med deras betyg, de tre viktigaste punkterna och en länk till hela rapporten. Ni skickar från er egen
            mejl. Ni ser när de öppnat rapporten.
          </p>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[
              [counts.ny, "att kontakta"],
              [counts.kontaktad, "kontaktade"],
              [opened, "öppnat rapporten"],
            ].map(([v, l]) => (
              <div key={l as string} className="rounded-xl bg-white/10 px-2 py-3">
                <dd className="font-display text-2xl font-semibold">{v}</dd>
                <dt className="text-xs text-fg-muted">{l}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-fg-muted">
            Mejla bara till företagens allmänna adresser (t.ex. info@) och helst aktiebolag. Enskilda firmor räknas som privatpersoner och kräver samtycke.
            Mejlet har alltid en rad om hur man tackar nej.
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(["alla", ...prospectStatuses] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium ${filter === s ? "bg-fg text-canvas" : "bg-surface text-fg-muted ring-1 ring-line hover:text-fg"}`}
            >
              {s === "alla" ? `Alla (${prospects.length})` : `${prospectStatusLabels[s]} (${counts[s]})`}
            </button>
          ))}
        </div>
        <label className="relative">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Sök" aria-label="Sök företag" className="h-9 w-48 rounded-full bg-surface pl-9 pr-3 text-sm ring-1 ring-inset ring-line focus:outline-none focus:ring-2 focus:ring-primary" />
        </label>
      </div>

      <div className="mt-3 overflow-x-auto rounded-2xl bg-surface shadow-card ring-1 ring-line">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-label text-fg-subtle">
              <th className="px-4 py-3 font-semibold">Företag</th>
              <th className="px-4 py-3 font-semibold">Betyg</th>
              <th className="px-4 py-3 font-semibold">Viktigast</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Rapport</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((p) => {
              const top = actionPlan(p.result).ranked[0];
              return (
                <tr key={p.id} onClick={() => setOpenId(p.id)} className="cursor-pointer border-b border-line last:border-0 hover:bg-fg/[0.02]">
                  <td className="px-4 py-3">
                    <p className="font-medium text-fg">{p.company || p.host}</p>
                    <p className="text-xs text-fg-muted">
                      {p.host}
                      {p.platform ? ` · ${p.platform}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`font-display text-lg font-semibold ${scoreTone(p.score ?? 0).text}`}>{p.score ?? "–"}</span>
                  </td>
                  <td className="max-w-[16rem] px-4 py-3 text-fg-muted">
                    <span className="line-clamp-1">{top?.label ?? "Inget att anmärka"}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusTone[p.status]}`}>{prospectStatusLabels[p.status]}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-fg-muted">
                    {p.viewedAt ? (
                      <span className="inline-flex items-center gap-1 font-medium text-pine-800">
                        <Eye size={13} />
                        Öppnad {p.viewCount > 1 ? `${p.viewCount} ggr` : ""}
                      </span>
                    ) : p.status === "kontaktad" ? (
                      "Inte öppnad än"
                    ) : (
                      "–"
                    )}
                  </td>
                </tr>
              );
            })}
            {visible.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-fg-muted">
                  {prospects.length ? "Inga företag matchar." : "Inga företag ännu. Klistra in några sajter ovan och kör Hemsidekollen."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selected &&
        createPortal(
          <ProspectDrawer prospect={selected} sender={sender} setSender={setSender} onClose={() => setOpenId(null)} onPatch={(patch) => patchLocal(selected.id, patch)} onRemove={() => setProspects((ps) => ps.filter((p) => p.id !== selected.id))} />,
          document.body,
        )}
    </div>
  );
}

function ProspectDrawer({
  prospect: p,
  sender,
  setSender,
  onClose,
  onPatch,
  onRemove,
}: {
  prospect: Prospect;
  sender: "Ada" | "Malin";
  setSender: (s: "Ada" | "Malin") => void;
  onClose: () => void;
  onPatch: (patch: Partial<Prospect>) => void;
  onRemove: () => void;
}) {
  const reportUrl = `${SITE}/rapport/${p.token}`;
  const [delivery, setDelivery] = useState<ReportDelivery>("lank");
  const draft = prospectEmail({ result: p.result, company: p.company, reportUrl, sender, delivery });
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const [email, setEmail] = useState(p.email ?? "");
  const [company, setCompany] = useState(p.company ?? "");
  const [notes, setNotes] = useState(p.notes ?? "");
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const [sending, startSend] = useTransition();
  // Byter man avsändare eller sätt att skicka skrivs utkastet om.
  function redraft(next: { sender?: "Ada" | "Malin"; delivery?: ReportDelivery }) {
    const d = prospectEmail({ result: p.result, company: company || p.company, reportUrl, sender: next.sender ?? sender, delivery: next.delivery ?? delivery });
    setSubject(d.subject);
    setBody(d.body);
  }
  function sendNow() {
    setError(null);
    startSend(async () => {
      const r = await sendProspectEmail(p.id, { to: email, subject, body, sender, attachPdf: delivery !== "lank" });
      if (r.error) setError(r.error);
      else {
        setSent(true);
        onPatch({ email, status: p.status === "ny" ? "kontaktad" : p.status, contactedAt: p.contactedAt ?? new Date().toISOString() });
      }
    });
  }
  const router = useRouter();

  function save(patch: Parameters<typeof updateProspect>[1]) {
    start(async () => {
      const r = await updateProspect(p.id, patch);
      if (r.error) setError(r.error);
    });
  }
  function mark(status: ProspectStatus) {
    onPatch({ status, contactedAt: status === "kontaktad" ? new Date().toISOString() : p.contactedAt });
    save({ status });
  }
  async function copy() {
    await navigator.clipboard.writeText(`${subject}\n\n${body}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  const mailto = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-ink-950/30 backdrop-blur-[2px]" onClick={onClose}>
      <aside role="dialog" aria-label={p.host} className="flex h-full w-full max-w-2xl flex-col overflow-y-auto bg-canvas shadow-pop" onClick={(e) => e.stopPropagation()}>
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-canvas/95 px-6 py-5 backdrop-blur">
          <div className="flex min-w-0 items-center gap-4">
            <span className={`font-display text-3xl font-semibold ${scoreTone(p.score ?? 0).text}`}>{p.score}</span>
            <div className="min-w-0">
              <p className="truncate font-display text-xl font-semibold text-fg">{p.company || p.host}</p>
              <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-fg-muted hover:text-fg">
                {p.host}
                <ExternalLink size={12} />
              </a>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Stäng" className="rounded-full p-1.5 text-fg-muted hover:bg-fg/5 hover:text-fg">
            <X size={20} />
          </button>
        </header>

        <div className="space-y-6 px-6 py-5">
          <div className="flex flex-wrap gap-1.5">
            {prospectStatuses.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => mark(s)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${p.status === s ? `${statusTone[s]} ring-2 ring-fg/20` : "bg-surface text-fg-muted ring-1 ring-line hover:text-fg"}`}
              >
                {prospectStatusLabels[s]}
              </button>
            ))}
          </div>
          {p.viewedAt && (
            <p className="flex items-center gap-2 rounded-xl bg-pine-50 px-4 py-2.5 text-sm text-pine-900 ring-1 ring-pine-100">
              <Eye size={15} />
              Öppnade rapporten {new Date(p.viewedAt).toLocaleString("sv-SE", { dateStyle: "medium", timeStyle: "short" })}
              {p.viewCount > 1 ? ` (${p.viewCount} gånger)` : ""}. Bra läge att ringa!
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Företagsnamn</span>
              <input value={company} onChange={(e) => setCompany(e.target.value)} onBlur={() => company !== (p.company ?? "") && (onPatch({ company }), save({ company }))} className="mt-1.5 h-10 w-full rounded-lg bg-surface px-3 text-sm ring-1 ring-inset ring-line-strong focus:outline-none focus:ring-2 focus:ring-primary" />
            </label>
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-label text-fg-subtle">E-post {p.email && p.email === email ? "(hittad på sajten)" : ""}</span>
              <input value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => email !== (p.email ?? "") && (onPatch({ email }), save({ email }))} placeholder="info@foretaget.se" className="mt-1.5 h-10 w-full rounded-lg bg-surface px-3 text-sm ring-1 ring-inset ring-line-strong focus:outline-none focus:ring-2 focus:ring-primary" />
            </label>
          </div>

          <div className="rounded-2xl bg-surface p-5 shadow-card ring-1 ring-line">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-lg font-semibold text-fg">Mejlet</p>
              <div className="inline-flex rounded-full bg-surface-sunken p-0.5 ring-1 ring-line">
                {(["Ada", "Malin"] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setSender(n);
                      redraft({ sender: n });
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${sender === n ? "bg-fg text-canvas" : "text-fg-muted"}`}
                  >
                    Från {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3">
              <p className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Rapporten skickas som</p>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {(
                  [
                    ["lank", "Länk", "Ni ser när de öppnar"],
                    ["pdf", "Bifogad PDF", "Inget att klicka på"],
                    ["bada", "Båda", "PDF och länk"],
                  ] as const
                ).map(([v, label, hint]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => {
                      setDelivery(v);
                      redraft({ delivery: v });
                    }}
                    className={`rounded-xl px-3 py-2 text-left ring-1 ${delivery === v ? "bg-pine-50 ring-pine-300" : "bg-surface ring-line hover:ring-line-strong"}`}
                  >
                    <span className="block text-sm font-medium text-fg">{label}</span>
                    <span className="block text-[11px] text-fg-muted">{hint}</span>
                  </button>
                ))}
              </div>
            </div>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Ämne" className="mt-4 h-10 w-full rounded-lg bg-surface-sunken px-3 text-sm font-medium ring-1 ring-inset ring-line focus:outline-none focus:ring-2 focus:ring-primary" />
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={16} aria-label="Mejltext" className="mt-2 w-full resize-y rounded-lg bg-surface-sunken px-3 py-2.5 text-sm leading-relaxed ring-1 ring-inset ring-line focus:outline-none focus:ring-2 focus:ring-primary" />
            {sent ? (
              <p className="mt-3 flex items-center gap-2 rounded-xl bg-pine-50 px-4 py-2.5 text-sm font-medium text-pine-900 ring-1 ring-pine-100">
                <Check size={16} />
                Skickat till {email}. Svar hamnar i info@.
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => confirm(`Skicka mejlet till ${email} nu?`) && sendNow()}
                disabled={!email || sending}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50"
              >
                {sending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                {sent ? "Skicka igen" : "Skicka nu"}
              </button>
              <a
                href={mailto}
                onClick={() => p.status === "ny" && mark("kontaktad")}
                className={`inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-sm font-medium text-fg ring-1 ring-line hover:ring-line-strong ${email ? "" : "pointer-events-none opacity-50"}`}
              >
                <Mail size={15} />
                Mejlprogrammet
              </a>
              <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-sm font-medium text-fg ring-1 ring-line hover:ring-line-strong">
                {copied ? <Check size={15} className="text-pine-700" /> : <Copy size={15} />}
                {copied ? "Kopierat" : "Kopiera text"}
              </button>
              <a href={`/rapport/${p.token}?forhandsvisning=1`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-sm font-medium text-fg ring-1 ring-line hover:ring-line-strong">
                <Eye size={15} />
                Se rapporten
              </a>
              <a href={`/api/admin/utskick/${p.id}/pdf`} className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-sm font-medium text-fg ring-1 ring-line hover:ring-line-strong">
                <Download size={15} />
                PDF
              </a>
            </div>
            <p className="mt-2 text-xs text-fg-subtle">
              &ldquo;Skicka nu&rdquo; skickar ett vanligt mejl från {sender} med {delivery === "lank" ? "länken" : "PDF:en bifogad"}. Använder ni mejlprogrammet eller kopierar texten{delivery !== "lank" ? ", ladda ner PDF:en och bifoga den själva" : ""}.
            </p>
          </div>

          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Anteckningar</span>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (p.notes ?? "") && (onPatch({ notes }), save({ notes }))} rows={3} placeholder="T.ex. Pratade med Anna, ring tillbaka i januari." className="mt-1.5 w-full resize-y rounded-lg bg-surface px-3 py-2 text-sm ring-1 ring-inset ring-line-strong focus:outline-none focus:ring-2 focus:ring-primary" />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                start(async () => {
                  const r = await prospectToInquiry(p.id, company);
                  if (r.error) setError(r.error);
                  else {
                    onPatch({ status: "svarat", inquiryId: r.inquiryId ?? null });
                    router.push("/admin/forfragningar");
                  }
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-fg px-4 py-2 text-sm font-medium text-canvas disabled:opacity-60"
            >
              <UserPlus size={15} />
              {p.inquiryId ? "Öppna i säljflödet" : "De svarade, lägg i säljflödet"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!confirm(`Ta bort ${p.host}?`)) return;
                start(async () => {
                  const r = await deleteProspect(p.id);
                  if (r.error) setError(r.error);
                  else {
                    onRemove();
                    onClose();
                  }
                });
              }}
              className="flex items-center gap-1.5 text-sm text-fg-muted hover:text-red-700"
            >
              <Trash2 size={14} />
              Ta bort
            </button>
          </div>
          {busy && <Loader2 size={16} className="animate-spin text-fg-muted" />}
          {error && <p className="text-sm text-red-700">{error}</p>}
          <p className="flex items-center gap-1.5 text-xs text-fg-subtle">
            <Mail size={12} />
            Inget skickas automatiskt. Ni trycker alltid själva.
          </p>
        </div>
      </aside>
    </div>
  );
}
