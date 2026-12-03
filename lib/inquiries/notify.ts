import { sendBrandedEmail } from "@/lib/email/send";
import { contactInfo } from "@/lib/data/site-info";
import { projectBudgetLabels, projectCategoryLabels, projectTimelineLabels } from "@/lib/constants";
import { sourceLabel } from "@/lib/inquiries/sources";
import type { ProjectBudget, ProjectCategory, ProjectTimeline } from "@/lib/types";

// Mejl som går ut när en förfrågan kommer in:
// 1. en notis till oss (så att vi kan hålla "svar inom 24 timmar"), med
//    svara-till satt till kunden så att man kan svara direkt från mejlet
// 2. en bekräftelse till kunden
//
// Mottagare för notisen: INQUIRY_NOTIFY_EMAIL (kommaseparerat för flera),
// annars info@. Adressen ligger i miljövariabel eftersom repot är publikt.

export type InquiryMail = {
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  description: string;
  categories?: ProjectCategory[];
  budget?: ProjectBudget;
  timeline?: ProjectTimeline;
  source?: string | null;
  page?: string | null;
};

const ADMIN_URL = "https://lindqvistholmgren.se/admin/forfragningar";

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

function recipients() {
  const list = (process.env.INQUIRY_NOTIFY_EMAIL ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return list.length ? list : [contactInfo.email];
}

const row = (label: string, value: string | undefined | null) =>
  value
    ? `<tr><td style="padding:7px 0;width:120px;vertical-align:top;color:#6b736f;font-size:13px;">${label}</td><td style="padding:7px 0;color:#121614;font-size:14px;">${value}</td></tr>`
    : "";

export async function notifyTeam(inquiry: InquiryMail, opts: { urgent?: boolean } = {}) {
  const source = inquiry.source ? sourceLabel(inquiry.source) : "Okänd källa";
  const categories = inquiry.categories
    ?.filter((c) => c !== "vet-inte")
    .map((c) => projectCategoryLabels[c])
    .join(", ");
  const budget = inquiry.budget && inquiry.budget !== "vet-inte" ? projectBudgetLabels[inquiry.budget] : null;
  const timeline = inquiry.timeline && inquiry.timeline !== "utforskar" ? projectTimelineLabels[inquiry.timeline] : null;
  const phoneLink = inquiry.phone ? `<a href="tel:${escape(inquiry.phone.replace(/[^\d+]/g, ""))}" style="color:#0b5b41;">${escape(inquiry.phone)}</a>` : null;
  const emailLink = inquiry.email ? `<a href="mailto:${escape(inquiry.email)}" style="color:#0b5b41;">${escape(inquiry.email)}</a>` : null;

  await sendBrandedEmail({
    to: recipients().join(", "),
    subject: `${opts.urgent ? "Ring upp: " : "Ny förfrågan: "}${inquiry.name}${inquiry.company ? ` (${inquiry.company})` : ""} · ${source}`,
    preheader: inquiry.description.slice(0, 120),
    heading: opts.urgent ? `${escape(inquiry.name)} vill bli uppringd` : `Ny förfrågan från ${escape(inquiry.name)}`,
    bodyHtml: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 14px;border-top:1px solid #e3e7e3;border-bottom:1px solid #e3e7e3;">
${row("Namn", escape(inquiry.name))}
${row("Företag", inquiry.company ? escape(inquiry.company) : null)}
${row("E-post", emailLink)}
${row("Telefon", phoneLink)}
${row("Gäller", categories ? escape(categories) : null)}
${row("Budget", budget ? escape(budget) : null)}
${row("Tidsram", timeline ? escape(timeline) : null)}
${row("Kom via", `${escape(source)}${inquiry.page ? ` · ${escape(inquiry.page)}` : ""}`)}
</table>
<div style="background-color:#f6f0fc;border-radius:12px;padding:16px 18px;white-space:pre-line;color:#121614;">${escape(inquiry.description)}</div>
<p style="margin:14px 0 0;font-size:13px;color:#6b736f;">${inquiry.email ? "Svara direkt på det här mejlet så går svaret till kunden." : "Ingen e-post angiven. Ring upp på numret ovan."}</p>`,
    text: `${opts.urgent ? "Ring upp" : "Ny förfrågan"}: ${inquiry.name}${inquiry.company ? ` (${inquiry.company})` : ""}\nE-post: ${inquiry.email ?? "-"}\nTelefon: ${inquiry.phone ?? "-"}\nKom via: ${source}${inquiry.page ? ` (${inquiry.page})` : ""}\n\n${inquiry.description}\n\n${ADMIN_URL}`,
    ctaLabel: "Öppna i admin",
    ctaUrl: ADMIN_URL,
    footerHtml: "Intern notis från lindqvistholmgren.se. Mottagare styrs av INQUIRY_NOTIFY_EMAIL i Vercel.",
    signature: false,
    replyTo: inquiry.email || undefined,
  });
}

// "Vi hör av oss senast …": nästa vardag om förfrågan kommer efter kl 15
// eller en helg, annars idag.
function replyBy(now = new Date()) {
  const se = new Date(now.toLocaleString("en-US", { timeZone: "Europe/Stockholm" }));
  const day = se.getDay();
  const late = se.getHours() >= 15;
  if (day >= 1 && day <= 5 && !late) return "under dagen";
  const next = new Date(se);
  do next.setDate(next.getDate() + 1);
  while (next.getDay() === 0 || next.getDay() === 6);
  const diff = Math.round((next.getTime() - se.getTime()) / 86400000);
  return diff <= 1 ? "i morgon" : `på ${next.toLocaleDateString("sv-SE", { weekday: "long" })}`;
}

export async function confirmToCustomer(inquiry: InquiryMail) {
  if (!inquiry.email) return;
  const first = inquiry.name.split(" ")[0];
  await sendBrandedEmail({
    to: inquiry.email,
    subject: "Tack! Vi har fått er förfrågan",
    preheader: `Vi hör av oss ${replyBy()}.`,
    heading: `Tack ${escape(first)}, vi har fått den!`,
    bodyHtml: `<p style="margin:0 0 14px;">Vi läser er förfrågan och hör av oss <strong>${replyBy()}</strong>, med frågor eller ett första förslag. Det kostar ingenting och ni förbinder er inte till något.</p>
<div style="background-color:#f4f6f3;border-radius:12px;padding:16px 18px;white-space:pre-line;color:#3f4642;font-size:14px;"><span style="display:block;font-size:12px;color:#8a918d;margin-bottom:6px;">Det här skickade ni:</span>${escape(inquiry.description)}</div>
<p style="margin:14px 0 0;">Kom ni på något mer? Svara bara på det här mejlet.</p>`,
    text: `Tack ${first}! Vi har fått er förfrågan och hör av oss ${replyBy()}.\n\nDet här skickade ni:\n${inquiry.description}\n\nSvara på mejlet om ni vill lägga till något.\n\nAda & Malin, Lindqvist / Holmgren`,
    ctaLabel: "Se vad vi har gjort",
    ctaUrl: "https://lindqvistholmgren.se/projekt",
    footerHtml: `Ni fick det här mejlet för att ni skickade en förfrågan på lindqvistholmgren.se. Frågor? Svara på mejlet eller skriv till <a href="mailto:${contactInfo.email}" style="color:#5b3a83;">${contactInfo.email}</a>.`,
    replyTo: contactInfo.email,
  });
}

// Skickar båda och loggar fel i stället för att kasta: en förfrågan som
// redan är sparad ska aldrig "misslyckas" för att ett mejl inte gick fram.
export async function sendInquiryMails(inquiry: InquiryMail, opts: { confirm?: boolean; urgent?: boolean } = {}) {
  const results = await Promise.allSettled([notifyTeam(inquiry, opts), opts.confirm === false ? Promise.resolve() : confirmToCustomer(inquiry)]);
  for (const r of results) if (r.status === "rejected") console.error("[förfrågan] Mejl kunde inte skickas", r.reason);
}
