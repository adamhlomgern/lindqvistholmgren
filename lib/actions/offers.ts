"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { verifySession } from "@/lib/auth/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { sendBrandedEmail } from "@/lib/email/send";
import { contactInfo } from "@/lib/data/site-info";
import { isRateLimited } from "@/lib/rate-limit";
import { money, offerTotals, starterSections, type OfferSection } from "@/lib/offers/model";
import { renderOfferPdf } from "@/lib/pdf/render";
import { getOfferByToken, OFFER_MIGRATION_HINT, toOffer } from "@/lib/offers/data";

const SITE = "https://lindqvistholmgren.se";
const missing = (m: string) => /relation .* does not exist|schema cache|could not find the table/i.test(m);
const escape = (v: string) => v.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
const token = () => randomBytes(12).toString("base64url");

export type OfferResult = { error?: string; ok?: boolean };

async function nextNumber(supabase: ReturnType<typeof createServiceRoleClient>) {
  const year = new Date().getFullYear();
  const { count } = await supabase.from("offers").select("*", { count: "exact", head: true }).gte("created_at", `${year}-01-01`);
  return `${year}-${String((count ?? 0) + 1).padStart(3, "0")}`;
}

function refresh(id?: string) {
  revalidatePath("/admin/offerter");
  if (id) revalidatePath(`/admin/offerter/${id}`);
}

// Ny offert med en enkel start som byggs på fritt, gärna förifylld från en
// förfrågan i säljflödet.
export async function createOffer(inquiryId?: string): Promise<OfferResult> {
  const { user } = await verifySession();
  const supabase = createServiceRoleClient();

  let prefill: Record<string, unknown> = {};
  if (inquiryId) {
    const { data: inquiry } = await supabase.from("projektforfragningar").select("*").eq("id", inquiryId).maybeSingle();
    if (inquiry) prefill = { customer_name: inquiry.name, customer_company: inquiry.company || null, customer_email: inquiry.email || null, customer_id: inquiry.customer_id ?? null, inquiry_id: inquiryId };
  }
  const valid = new Date();
  valid.setDate(valid.getDate() + 30);
  const sender = (user.user_metadata?.name as string | undefined)?.split(" ")[0] ?? null;

  const { data, error } = await supabase
    .from("offers")
    .insert({
      token: token(),
      number: await nextNumber(supabase),
      title: "Offert",
      customer_name: "",
      contact_person: sender,
      intro: "Tack för ett trevligt samtal! Här är vårt förslag. Hör av er om något är oklart eller om ni vill ändra något.",
      valid_until: valid.toISOString().slice(0, 10),
      sections: starterSections(),
      ...prefill,
    })
    .select("id")
    .single();
  if (error) return { error: missing(error.message) ? OFFER_MIGRATION_HINT : error.message };
  refresh();
  redirect(`/admin/offerter/${data.id}`);
}

export type OfferDraft = {
  title: string;
  customerName: string;
  customerCompany: string | null;
  customerEmail: string | null;
  contactPerson: string | null;
  intro: string | null;
  validUntil: string | null;
  pricesExVat: boolean;
  coverImage: string | null;
  sections: OfferSection[];
};

export async function saveOffer(id: string, draft: OfferDraft): Promise<OfferResult> {
  await verifySession();
  const supabase = createServiceRoleClient();
  const { data: current } = await supabase.from("offers").select("status").eq("id", id).maybeSingle();
  if (!current) return { error: "Offerten finns inte." };
  if (current.status === "godkand") return { error: "Offerten är godkänd och kan inte ändras. Duplicera den för att göra en ny version." };
  if (!Array.isArray(draft.sections) || JSON.stringify(draft.sections).length > 500_000) return { error: "Offerten är för stor." };

  const { error } = await supabase
    .from("offers")
    .update({
      title: draft.title.trim().slice(0, 160) || "Offert",
      customer_name: draft.customerName.trim().slice(0, 120),
      customer_company: draft.customerCompany?.trim().slice(0, 120) || null,
      customer_email: draft.customerEmail?.trim().slice(0, 200) || null,
      contact_person: draft.contactPerson?.trim().slice(0, 60) || null,
      intro: draft.intro?.trim().slice(0, 4000) || null,
      valid_until: draft.validUntil && /^\d{4}-\d{2}-\d{2}$/.test(draft.validUntil) ? draft.validUntil : null,
      prices_ex_vat: draft.pricesExVat,
      cover_image: draft.coverImage?.trim().slice(0, 1000) || null,
      sections: draft.sections,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { error: error.message };
  refresh(id);
  return { ok: true };
}

// Mejlar kunden en länk till offerten (samma mejlmall som resten).
export async function sendOffer(id: string, message: string, how: { link: boolean; pdf: boolean } = { link: true, pdf: false }): Promise<OfferResult> {
  const { user } = await verifySession();
  const supabase = createServiceRoleClient();
  const { data } = await supabase.from("offers").select("*").eq("id", id).maybeSingle();
  if (!data) return { error: "Offerten finns inte." };
  const offer = toOffer(data);
  if (!offer.customerEmail) return { error: "Fyll i kundens e-post först." };
  const sender = offer.contactPerson || (user.user_metadata?.name as string | undefined) || "Lindqvist / Holmgren";
  const link = `${SITE}/offert/${offer.token}`;
  const { oneTime, monthly } = offerTotals(offer.sections);
  if (!how.link && !how.pdf) return { error: "Välj länk, PDF eller båda." };
  let pdf: Buffer | null = null;
  if (how.pdf) {
    try {
      pdf = await renderOfferPdf(offer, []);
    } catch (e) {
      console.error("[offert] PDF misslyckades", e);
      return { error: "PDF:en gick inte att skapa. Skicka med länk i stället." };
    }
  }
  const linkText = how.link
    ? "Offerten finns på länken nedan. Där kan ni läsa allt, välja tillval och godkänna direkt."
    : "Offerten ligger bifogad som PDF. Godkänn genom att svara på mejlet, eller skriv under och skicka tillbaka.";
  try {
    await sendBrandedEmail({
      to: offer.customerEmail,
      subject: `Offert ${offer.number}: ${offer.title}`,
      preheader: `Här är vårt förslag${oneTime ? `, ${money(oneTime)}` : ""}${monthly ? ` + ${money(monthly)}/mån` : ""}.`,
      heading: `Här är vår offert, ${escape(offer.customerName.split(" ")[0] || "")}`.replace(/, $/, ""),
      bodyHtml: `${message.trim() ? `<p style="margin:0 0 14px;white-space:pre-line;">${escape(message.trim())}</p>` : ""}<p style="margin:0;"><strong>${escape(offer.title)}</strong>. ${linkText}${how.link && how.pdf ? " Den finns också bifogad som PDF." : ""} Har ni frågor, svara bara på det här mejlet.</p>`,
      text: `${message.trim() ? `${message.trim()}\n\n` : ""}Offert ${offer.number}: ${offer.title}\n${how.link ? link : "Bifogad som PDF."}\n\n${sender}, Lindqvist / Holmgren`,
      ctaLabel: how.link ? "Öppna offerten" : "",
      ctaUrl: how.link ? link : "",
      attachments: pdf ? [{ filename: `Offert ${offer.number} - ${offer.title.replace(/[\\/:*?"<>|]/g, "")}.pdf`, content: pdf, contentType: "application/pdf" }] : undefined,
      footerHtml: `Offert ${escape(offer.number)}${offer.validUntil ? `, giltig till ${escape(offer.validUntil)}` : ""}. Frågor? Svara på mejlet eller skriv till <a href="mailto:${contactInfo.email}" style="color:#5b3a83;">${contactInfo.email}</a>.`,
      replyTo: contactInfo.email,
    });
  } catch (e) {
    console.error("[offert] Mejlet kunde inte skickas", e);
    return { error: "Mejlet kunde inte skickas. Kopiera länken och skicka själv i stället." };
  }
  await supabase
    .from("offers")
    .update({ status: offer.status === "utkast" ? "skickad" : offer.status, sent_at: new Date().toISOString() })
    .eq("id", id);
  refresh(id);
  return { ok: true };
}

// Markera som skickad utan att mejla (när ni skickat länken själva).
export async function markOfferSent(id: string): Promise<OfferResult> {
  await verifySession();
  const supabase = createServiceRoleClient();
  const { error } = await supabase.from("offers").update({ status: "skickad", sent_at: new Date().toISOString() }).eq("id", id).eq("status", "utkast");
  if (error) return { error: error.message };
  refresh(id);
  return { ok: true };
}

export async function duplicateOffer(id: string): Promise<OfferResult> {
  await verifySession();
  const supabase = createServiceRoleClient();
  const { data } = await supabase.from("offers").select("*").eq("id", id).maybeSingle();
  if (!data) return { error: "Offerten finns inte." };
  const { data: copy, error } = await supabase
    .from("offers")
    .insert({
      token: token(),
      number: await nextNumber(supabase),
      title: data.title,
      customer_name: data.customer_name,
      customer_company: data.customer_company,
      customer_email: data.customer_email,
      customer_id: data.customer_id,
      inquiry_id: data.inquiry_id,
      contact_person: data.contact_person,
      intro: data.intro,
      valid_until: data.valid_until,
      prices_ex_vat: data.prices_ex_vat,
      cover_image: data.cover_image ?? null,
      sections: data.sections,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };
  refresh();
  redirect(`/admin/offerter/${copy.id}`);
}

export async function deleteOffer(id: string) {
  await verifySession();
  const supabase = createServiceRoleClient();
  await supabase.from("offers").delete().eq("id", id);
  refresh();
  redirect("/admin/offerter");
}

// ---- Kundens svar (publikt, via token) -------------------------------------

export async function respondToOffer(
  offerToken: string,
  response: { accept: true; name: string; options: string[] } | { accept: false; reason: string },
): Promise<OfferResult> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (isRateLimited(`offert:${ip}`, 10)) return { error: "För många försök. Vänta en stund." };
  const offer = await getOfferByToken(offerToken);
  if (!offer) return { error: "Offerten finns inte." };
  if (offer.status === "godkand" || offer.status === "nekad") return { error: "Offerten är redan besvarad." };
  if (offer.status === "utkast") return { error: "Offerten är inte skickad än." };
  const supabase = createServiceRoleClient();
  const optionIds = new Set(offer.sections.flatMap((s) => (s.type === "tillval" ? s.items.map((i) => i.id) : [])));

  if (response.accept) {
    const name = response.name.trim().slice(0, 120);
    if (name.length < 2) return { error: "Skriv ert namn." };
    const options = response.options.filter((o) => optionIds.has(o));
    const { error } = await supabase
      .from("offers")
      .update({ status: "godkand", accepted_at: new Date().toISOString(), accepted_by: name, accepted_options: options })
      .eq("id", offer.id)
      .in("status", ["skickad", "visad"]);
    if (error) return { error: "Något gick fel. Försök igen eller mejla oss." };
    const { oneTime, monthly } = offerTotals(offer.sections, options);
    const summary = `${oneTime ? money(oneTime) : ""}${oneTime && monthly ? " + " : ""}${monthly ? `${money(monthly)}/mån` : ""}${offer.pricesExVat ? " ex. moms" : ""}`;
    await notify(offer.number, `Offert ${offer.number} godkänd av ${name}`, `${escape(name)} har godkänt <strong>${escape(offer.title)}</strong> (${escape(offer.customerCompany || offer.customerName)}). Totalt: ${escape(summary)}.${options.length ? ` Valde ${options.length} tillval.` : ""}`, offer.id);
    if (offer.customerEmail) {
      await sendBrandedEmail({
        to: offer.customerEmail,
        subject: `Tack! Offert ${offer.number} är godkänd`,
        heading: "Tack, nu kör vi!",
        bodyHtml: `<p style="margin:0 0 12px;">Vi har tagit emot ert godkännande av <strong>${escape(offer.title)}</strong>. Vi hör av oss inom kort med nästa steg och en tid för uppstart.</p><p style="margin:0;">Ni kan alltid se offerten igen via knappen nedan.</p>`,
        ctaLabel: "Se offerten",
        ctaUrl: `${SITE}/offert/${offer.token}`,
        footerHtml: `Offert ${escape(offer.number)}. Godkänd av ${escape(name)}.`,
        replyTo: contactInfo.email,
      }).catch((e) => console.error("[offert] Bekräftelse kunde inte skickas", e));
    }
  } else {
    const reason = response.reason.trim().slice(0, 1000);
    const { error } = await supabase
      .from("offers")
      .update({ status: "nekad", declined_at: new Date().toISOString(), decline_reason: reason || null })
      .eq("id", offer.id)
      .in("status", ["skickad", "visad"]);
    if (error) return { error: "Något gick fel. Försök igen eller mejla oss." };
    await notify(offer.number, `Offert ${offer.number} nekad`, `${escape(offer.customerCompany || offer.customerName)} tackade nej till <strong>${escape(offer.title)}</strong>.${reason ? ` Anledning: ${escape(reason)}` : ""}`, offer.id);
  }
  revalidatePath(`/offert/${offerToken}`);
  refresh(offer.id);
  return { ok: true };
}

async function notify(number: string, subject: string, html: string, id: string) {
  const to = (process.env.INQUIRY_NOTIFY_EMAIL ?? contactInfo.email).split(",").map((s) => s.trim()).filter(Boolean).join(", ");
  await sendBrandedEmail({
    to,
    subject,
    heading: subject,
    bodyHtml: `<p style="margin:0;">${html}</p>`,
    ctaLabel: "Öppna offerten i admin",
    ctaUrl: `${SITE}/admin/offerter/${id}`,
    footerHtml: `Intern notis om offert ${escape(number)}.`,
    signature: false,
  }).catch((e) => console.error("[offert] Notis kunde inte skickas", e));
}

// ---- Egna sparade block -------------------------------------------------

export async function saveOfferBlock(name: string, section: OfferSection): Promise<OfferResult & { id?: string }> {
  await verifySession();
  const clean = name.trim().slice(0, 80);
  if (!clean) return { error: "Ge blocket ett namn." };
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase.from("offer_blocks").insert({ name: clean, section }).select("id").single();
  if (error) return { error: missing(error.message) ? OFFER_MIGRATION_HINT : error.message };
  revalidatePath("/admin/offerter", "layout");
  return { ok: true, id: data.id };
}

export async function deleteOfferBlock(id: string): Promise<OfferResult> {
  await verifySession();
  const supabase = createServiceRoleClient();
  const { error } = await supabase.from("offer_blocks").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/offerter", "layout");
  return { ok: true };
}
