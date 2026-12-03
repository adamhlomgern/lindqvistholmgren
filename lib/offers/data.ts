import { createServiceRoleClient } from "@/lib/supabase/server";
import { offerStatuses, type Offer, type OfferSection, type OfferStatus } from "@/lib/offers/model";

export const OFFER_MIGRATION_HINT = "Kör docs/migrations/2026-12-04-utskick-och-offerter.sql i Supabase först.";
const missing = (m: string) => /relation .* does not exist|schema cache|could not find the table/i.test(m);

export function toOffer(row: Record<string, unknown>): Offer {
  return {
    id: row.id as string,
    token: row.token as string,
    number: row.number as string,
    title: row.title as string,
    customerName: (row.customer_name as string) ?? "",
    customerCompany: (row.customer_company as string | null) ?? null,
    customerEmail: (row.customer_email as string | null) ?? null,
    customerId: (row.customer_id as string | null) ?? null,
    inquiryId: (row.inquiry_id as string | null) ?? null,
    contactPerson: (row.contact_person as string | null) ?? null,
    intro: (row.intro as string | null) ?? null,
    validUntil: (row.valid_until as string | null) ?? null,
    pricesExVat: row.prices_ex_vat !== false,
    coverImage: (row.cover_image as string | null) ?? null,
    sections: Array.isArray(row.sections) ? (row.sections as OfferSection[]) : [],
    status: (offerStatuses as readonly string[]).includes(row.status as string) ? (row.status as OfferStatus) : "utkast",
    sentAt: (row.sent_at as string | null) ?? null,
    viewedAt: (row.viewed_at as string | null) ?? null,
    acceptedAt: (row.accepted_at as string | null) ?? null,
    acceptedBy: (row.accepted_by as string | null) ?? null,
    acceptedOptions: (row.accepted_options as string[] | null) ?? null,
    declinedAt: (row.declined_at as string | null) ?? null,
    declineReason: (row.decline_reason as string | null) ?? null,
    createdAt: row.created_at as string,
    updatedAt: (row.updated_at as string) ?? (row.created_at as string),
  };
}

export async function getOffers(): Promise<{ offers: Offer[]; error: string | null }> {
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase.from("offers").select("*").order("created_at", { ascending: false });
  if (error) return { offers: [], error: missing(error.message) ? OFFER_MIGRATION_HINT : error.message };
  return { offers: (data ?? []).map(toOffer), error: null };
}

export async function getOfferById(id: string): Promise<Offer | null> {
  const supabase = createServiceRoleClient();
  const { data } = await supabase.from("offers").select("*").eq("id", id).maybeSingle();
  return data ? toOffer(data) : null;
}

export async function getOfferByToken(token: string): Promise<Offer | null> {
  if (!/^[A-Za-z0-9_-]{10,64}$/.test(token)) return null;
  const supabase = createServiceRoleClient();
  const { data } = await supabase.from("offers").select("*").eq("token", token).maybeSingle();
  return data ? toOffer(data) : null;
}

// Första gången kunden öppnar en skickad offert.
export async function recordOfferView(offer: Offer) {
  if (offer.viewedAt) return;
  const supabase = createServiceRoleClient();
  await supabase
    .from("offers")
    .update({ viewed_at: new Date().toISOString(), ...(offer.status === "skickad" ? { status: "visad" } : {}) })
    .eq("id", offer.id);
}

export type SavedBlock = { id: string; name: string; section: OfferSection };

export async function getSavedBlocks(): Promise<SavedBlock[]> {
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase.from("offer_blocks").select("*").order("created_at", { ascending: false });
  if (error) return [];
  return (data ?? []).map((r) => ({ id: r.id as string, name: r.name as string, section: r.section as OfferSection }));
}
