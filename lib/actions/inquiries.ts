"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/auth/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { pipelineStatuses, type InquiryNote, type PipelineStatus } from "@/lib/inquiries/pipeline";

export type PipelineResult = { error?: string };

const migrationHint = "Kör docs/migrations/2026-12-03-inquiry-pipeline.sql i Supabase först.";
const explain = (message: string) => (/column|schema cache/i.test(message) ? migrationHint : message);

function refresh() {
  revalidatePath("/admin/forfragningar");
  revalidatePath("/admin");
}

export async function deleteInquiry(id: string) {
  await verifySession();
  const supabase = createServiceRoleClient();
  await supabase.from("projektforfragningar").delete().eq("id", id);
  redirect("/admin/forfragningar");
}

// Flytta en förfrågan i säljflödet. Första gången den lämnar "Ny" sparas
// när vi tog kontakt, så att svarstiden går att mäta.
export async function setInquiryStatus(id: string, status: PipelineStatus, lostReason?: string): Promise<PipelineResult> {
  const session = await verifySession();
  if (!pipelineStatuses.includes(status)) return { error: "Okänd status." };
  const supabase = createServiceRoleClient();
  const { data: current, error: readError } = await supabase.from("projektforfragningar").select("*").eq("id", id).maybeSingle();
  if (readError || !current) return { error: readError ? explain(readError.message) : "Förfrågan finns inte." };

  const now = new Date().toISOString();
  const update: Record<string, unknown> = { status, status_changed_at: now };
  if (status !== "ny" && !current.contacted_at) update.contacted_at = now;
  if (status === "forlorad") update.lost_reason = lostReason?.trim() || null;
  if (!["vunnen", "forlorad"].includes(status) && current.lost_reason) update.lost_reason = null;
  if (status === "vunnen" || status === "forlorad") update.follow_up = null;

  const note: InquiryNote = { at: now, text: `Status: ${status}${status === "forlorad" && lostReason ? ` (${lostReason.trim()})` : ""}`, author: authorOf(session) };
  update.notes = [...(Array.isArray(current.notes) ? current.notes : []), note];

  const { error } = await supabase.from("projektforfragningar").update(update).eq("id", id);
  if (error) return { error: explain(error.message) };
  refresh();
  return {};
}

export async function updateInquiryDetails(
  id: string,
  patch: { value?: number | null; followUp?: string | null; owner?: string | null },
): Promise<PipelineResult> {
  await verifySession();
  const update: Record<string, unknown> = {};
  if (patch.value !== undefined) update.value = patch.value === null || Number.isNaN(patch.value) ? null : Math.max(0, Math.round(patch.value));
  if (patch.followUp !== undefined) update.follow_up = patch.followUp && /^\d{4}-\d{2}-\d{2}$/.test(patch.followUp) ? patch.followUp : null;
  if (patch.owner !== undefined) update.owner = patch.owner?.trim() || null;
  const supabase = createServiceRoleClient();
  const { error } = await supabase.from("projektforfragningar").update(update).eq("id", id);
  if (error) return { error: explain(error.message) };
  refresh();
  return {};
}

export async function addInquiryNote(id: string, text: string): Promise<PipelineResult & { note?: InquiryNote }> {
  const session = await verifySession();
  const clean = text.trim().slice(0, 2000);
  if (!clean) return { error: "Skriv något först." };
  const supabase = createServiceRoleClient();
  const { data: current, error: readError } = await supabase.from("projektforfragningar").select("notes").eq("id", id).maybeSingle();
  if (readError) return { error: explain(readError.message) };
  const note: InquiryNote = { at: new Date().toISOString(), text: clean, author: authorOf(session) };
  const notes = [...(Array.isArray(current?.notes) ? current.notes : []), note];
  const { error } = await supabase.from("projektforfragningar").update({ notes }).eq("id", id);
  if (error) return { error: explain(error.message) };
  refresh();
  return { note };
}

// Skapar en kund av förfrågan (eller kopplar till en befintlig med samma
// e-post) och skickar vidare till kundens sida.
export async function convertInquiryToCustomer(id: string): Promise<PipelineResult> {
  await verifySession();
  const supabase = createServiceRoleClient();
  const { data: inquiry, error } = await supabase.from("projektforfragningar").select("*").eq("id", id).maybeSingle();
  if (error || !inquiry) return { error: error ? explain(error.message) : "Förfrågan finns inte." };
  if (inquiry.customer_id) redirect(`/admin/kunder/${inquiry.customer_id}`);

  let customerId: string | null = null;
  if (inquiry.email) {
    const { data: existing } = await supabase.from("customers").select("id").eq("email", inquiry.email).maybeSingle();
    customerId = existing?.id ?? null;
  }
  if (!customerId) {
    const { data: created, error: createError } = await supabase
      .from("customers")
      .insert({
        name: inquiry.name,
        company: inquiry.company || null,
        email: inquiry.email || null,
        phone: inquiry.phone || null,
        notes: `Från förfrågan ${new Date(inquiry.created_at).toLocaleDateString("sv-SE")}:\n${inquiry.description}`,
      })
      .select("id")
      .single();
    if (createError) return { error: `Kunde inte skapa kunden: ${createError.message}` };
    customerId = created.id;
  }
  const { error: linkError } = await supabase.from("projektforfragningar").update({ customer_id: customerId }).eq("id", id);
  if (linkError) return { error: explain(linkError.message) };
  revalidatePath("/admin/kunder");
  refresh();
  redirect(`/admin/kunder/${customerId}`);
}

function authorOf(session: unknown): string | null {
  const s = session as { user?: { email?: string; user_metadata?: { name?: string } } } | null;
  return s?.user?.user_metadata?.name ?? s?.user?.email?.split("@")[0] ?? null;
}
