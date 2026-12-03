import { NextRequest, NextResponse } from "next/server";
import { getInquiries, type Inquiry } from "@/lib/data/inquiries";
import { kr, needsAction, pipelineStats, statusLabels } from "@/lib/inquiries/pipeline";
import { sourceLabel } from "@/lib/inquiries/sources";
import { sendBrandedEmail } from "@/lib/email/send";
import { createServiceRoleClient } from "@/lib/supabase/server";

// Morgonmejl (vardagar, via GitHub Actions .github/workflows/lead-digest.yml):
// obesvarade förfrågningar, dagens påminnelser och Hemsidekollen-leads att
// följa upp. Skickas bara när det finns något att göra. Skyddas av samma
// CRON_SECRET som inkorgssynken.

const ADMIN = "https://lindqvistholmgren.se/admin/forfragningar";
const escape = (v: string) => v.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
const hoursAgo = (iso: string) => Math.round((Date.now() - new Date(iso).getTime()) / 3600000);

function list(title: string, items: Inquiry[], why: (i: Inquiry) => string) {
  if (!items.length) return "";
  return `<p style="margin:18px 0 8px;font-weight:700;color:#121614;">${title} (${items.length})</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e3e7e3;">
${items
  .map(
    (i) => `<tr><td style="padding:10px 0;border-bottom:1px solid #e3e7e3;">
<div style="font-weight:600;color:#121614;">${escape(i.name)}${i.company ? ` <span style="font-weight:400;color:#6b736f;">· ${escape(i.company)}</span>` : ""}</div>
<div style="font-size:13px;color:#6b736f;">${escape(why(i))} · ${escape(sourceLabel(i.source))}${i.value ? ` · ${kr(i.value)}` : ""}</div>
<div style="font-size:13px;color:#3f4642;margin-top:3px;">${escape(i.description.slice(0, 140))}${i.description.length > 140 ? "…" : ""}</div>
</td></tr>`,
  )
  .join("")}
</table>`;
}

export async function POST(request: NextRequest) {
  if (request.headers.get("x-cron-secret") !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // Utan säljflödets kolumner (migrationen 2026-12-03) ser alla gamla
  // förfrågningar ut som obesvarade — skicka då inget.
  const { error: columnError } = await createServiceRoleClient().from("projektforfragningar").select("status").limit(1);
  if (columnError) return NextResponse.json({ sent: false, reason: "migrationen för säljflödet är inte körd" });

  const inquiries = await getInquiries();
  const { unanswered, overdue, reportLeads } = needsAction(inquiries);
  const total = unanswered.length + overdue.length + reportLeads.length;
  if (total === 0) return NextResponse.json({ sent: false, reason: "inget att följa upp" });

  const stats = pipelineStats(inquiries);
  const recipients = (process.env.INQUIRY_NOTIFY_EMAIL ?? "info@lindqvistholmgren.se").split(",").map((s) => s.trim()).filter(Boolean);

  await sendBrandedEmail({
    to: recipients.join(", "),
    subject: `God morgon! ${total} ${total === 1 ? "förfrågan" : "förfrågningar"} att följa upp idag`,
    preheader: `${unanswered.length} obesvarade, ${overdue.length} påminnelser, ${reportLeads.length} rapport-leads.`,
    heading: "Dagens uppföljningar",
    bodyHtml: `<p style="margin:0;">Öppet värde i säljflödet: <strong>${kr(stats.openValue)}</strong>${stats.within24 !== null ? ` · ${stats.within24} % besvarade inom 24 h senaste 90 dagarna` : ""}.</p>
${list("Obesvarade", unanswered, (i) => `Kom in för ${hoursAgo(i.createdAt)} h sedan`)}
${list("Påminnelser", overdue, (i) => `${statusLabels[i.status]}, påminnelse ${i.followUp}`)}
${list("Fick Hemsidekollens rapport, följ upp", reportLeads, (i) => `Rapport skickad för ${Math.round(hoursAgo(i.createdAt) / 24)} dagar sedan`)}`,
    text: `Dagens uppföljningar: ${unanswered.length} obesvarade, ${overdue.length} påminnelser, ${reportLeads.length} rapport-leads.\n\n${ADMIN}`,
    ctaLabel: "Öppna säljflödet",
    ctaUrl: ADMIN,
    footerHtml: "Skickas vardagsmorgnar när det finns något att följa upp.",
    signature: false,
  });

  return NextResponse.json({ sent: true, total });
}
