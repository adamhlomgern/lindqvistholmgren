"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/auth/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { prospectStatuses, type ProspectStatus } from "@/lib/prospects/types";
import { getProspectById } from "@/lib/prospects/data";
import { sendPlainEmail } from "@/lib/email/send";
import { renderAuditReportPdf } from "@/lib/pdf/render";

export type ProspectResult = { error?: string; inquiryId?: string };

export async function updateProspect(
  id: string,
  patch: { status?: ProspectStatus; email?: string | null; company?: string | null; notes?: string | null },
): Promise<ProspectResult> {
  await verifySession();
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.status && prospectStatuses.includes(patch.status)) {
    update.status = patch.status;
    if (patch.status === "kontaktad") update.contacted_at = new Date().toISOString();
  }
  if (patch.email !== undefined) update.email = patch.email?.trim().slice(0, 200) || null;
  if (patch.company !== undefined) update.company = patch.company?.trim().slice(0, 120) || null;
  if (patch.notes !== undefined) update.notes = patch.notes?.trim().slice(0, 2000) || null;
  const supabase = createServiceRoleClient();
  const { error } = await supabase.from("prospects").update(update).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/utskick");
  return {};
}

export async function deleteProspect(id: string): Promise<ProspectResult> {
  await verifySession();
  const supabase = createServiceRoleClient();
  const { error } = await supabase.from("prospects").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/utskick");
  return {};
}

// Har företaget svarat? Lägg in det som en förfrågan i säljflödet (källa
// "utskick") så att det följs upp som alla andra.
export async function prospectToInquiry(id: string, name: string): Promise<ProspectResult> {
  await verifySession();
  const supabase = createServiceRoleClient();
  const { data: p, error } = await supabase.from("prospects").select("*").eq("id", id).maybeSingle();
  if (error || !p) return { error: error?.message ?? "Hittar inte företaget." };
  if (p.inquiry_id) return { inquiryId: p.inquiry_id };
  const basic = {
    categories: ["webb"],
    budget: "vet-inte",
    timeline: "utforskar",
    description: `Svarade på vårt utskick om ${p.url} (Hemsidekollen ${p.score}/100).${p.notes ? `\n\n${p.notes}` : ""}`,
    name: name.trim() || p.company || p.host,
    company: p.company ?? p.host,
    email: p.email ?? "",
    phone: "",
  };
  const pipeline = { source: "utskick", page: "/admin/utskick", status: "kontaktad", contacted_at: p.contacted_at ?? new Date().toISOString() };
  let { data: created, error: insertError } = await supabase.from("projektforfragningar").insert({ ...basic, ...pipeline }).select("id").single();
  // Saknas säljflödets kolumner sparas en vanlig förfrågan.
  if (insertError && /column|schema cache/i.test(insertError.message)) {
    ({ data: created, error: insertError } = await supabase.from("projektforfragningar").insert(basic).select("id").single());
  }
  if (insertError || !created) return { error: insertError?.message ?? "Kunde inte skapa förfrågan." };
  await supabase.from("prospects").update({ inquiry_id: created.id, status: "svarat", updated_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/admin/utskick");
  revalidatePath("/admin/forfragningar");
  return { inquiryId: created.id };
}

// Skicka mejlet direkt från systemet, som ett vanligt personligt mejl från
// den som är vald som avsändare. Svar hamnar i info@. Rapporten bifogas som
// PDF om ni valt det. Företaget markeras som kontaktat.
export async function sendProspectEmail(
  id: string,
  mail: { to: string; subject: string; body: string; sender: string; attachPdf: boolean },
): Promise<ProspectResult> {
  await verifySession();
  const to = mail.to.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { error: "Fyll i en giltig e-postadress." };
  if (!mail.subject.trim() || !mail.body.trim()) return { error: "Ämne och text behövs." };
  const p = await getProspectById(id);
  if (!p) return { error: "Hittar inte företaget." };
  let attachments: { filename: string; content: Buffer; contentType: string }[] | undefined;
  if (mail.attachPdf) {
    try {
      attachments = [{ filename: `Hemsidekollen - ${p.host}.pdf`, content: await renderAuditReportPdf(p.result, null), contentType: "application/pdf" }];
    } catch (error) {
      console.error("[utskick] PDF misslyckades", error);
      return { error: "PDF:en gick inte att skapa. Prova att skicka med länk i stället." };
    }
  }
  try {
    await sendPlainEmail({
      to,
      subject: mail.subject.trim().slice(0, 200),
      text: mail.body.slice(0, 10000),
      fromName: `${mail.sender.trim().slice(0, 40) || "Lindqvist / Holmgren"}, Lindqvist / Holmgren`,
      attachments,
    });
  } catch (error) {
    console.error("[utskick] mejlet gick inte iväg", error);
    return { error: "Mejlet gick inte att skicka. Kontrollera mejlinställningarna eller skicka från ert mejlprogram." };
  }
  const now = new Date().toISOString();
  const supabase = createServiceRoleClient();
  await supabase
    .from("prospects")
    .update({ email: to, status: p.status === "ny" ? "kontaktad" : p.status, contacted_at: p.contactedAt ?? now, updated_at: now })
    .eq("id", id);
  revalidatePath("/admin/utskick");
  return {};
}
