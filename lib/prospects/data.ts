import { randomBytes } from "node:crypto";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type { AuditResult } from "@/lib/site-audit/analyze";
import { prospectStatuses, type Prospect, type ProspectStatus } from "@/lib/prospects/types";

export { prospectStatuses, prospectStatusLabels, type Prospect, type ProspectStatus } from "@/lib/prospects/types";

// Utskick: företag vi kört Hemsidekollen på och vill kontakta (tabellen
// prospects, se docs/migrations/2026-12-04-utskick-och-offerter.sql).

export const MIGRATION_HINT = "Kör docs/migrations/2026-12-04-utskick-och-offerter.sql i Supabase först.";
export const isMissingTable = (message: string) => /relation .* does not exist|schema cache|could not find the table/i.test(message);

function toProspect(row: Record<string, unknown>): Prospect {
  return {
    id: row.id as string,
    token: row.token as string,
    url: row.url as string,
    host: row.host as string,
    company: (row.company as string | null) ?? null,
    email: (row.email as string | null) ?? null,
    score: (row.score as number | null) ?? null,
    platform: (row.platform as string | null) ?? null,
    result: row.result as AuditResult,
    status: (prospectStatuses as readonly string[]).includes(row.status as string) ? (row.status as ProspectStatus) : "ny",
    notes: (row.notes as string | null) ?? null,
    contactedAt: (row.contacted_at as string | null) ?? null,
    viewedAt: (row.viewed_at as string | null) ?? null,
    viewCount: (row.view_count as number | null) ?? 0,
    inquiryId: (row.inquiry_id as string | null) ?? null,
    createdAt: row.created_at as string,
    updatedAt: (row.updated_at as string) ?? (row.created_at as string),
  };
}

export async function getProspects(): Promise<{ prospects: Prospect[]; error: string | null }> {
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase.from("prospects").select("*").order("created_at", { ascending: false });
  if (error) return { prospects: [], error: isMissingTable(error.message) ? MIGRATION_HINT : error.message };
  return { prospects: (data ?? []).map(toProspect), error: null };
}

export async function getProspectById(id: string): Promise<Prospect | null> {
  if (!id || id.length > 64) return null;
  const supabase = createServiceRoleClient();
  const { data } = await supabase.from("prospects").select("*").eq("id", id).maybeSingle();
  return data ? toProspect(data) : null;
}

export async function getProspectByToken(token: string): Promise<Prospect | null> {
  if (!/^[A-Za-z0-9_-]{10,64}$/.test(token)) return null;
  const supabase = createServiceRoleClient();
  const { data } = await supabase.from("prospects").select("*").eq("token", token).maybeSingle();
  return data ? toProspect(data) : null;
}

export async function recordProspectView(prospect: Prospect) {
  const supabase = createServiceRoleClient();
  await supabase
    .from("prospects")
    .update({ viewed_at: prospect.viewedAt ?? new Date().toISOString(), view_count: prospect.viewCount + 1 })
    .eq("id", prospect.id);
}

// Sparar (eller uppdaterar, om samma sajt redan finns) ett kört resultat.
export async function upsertProspect(result: AuditResult): Promise<{ prospect?: Prospect; error?: string }> {
  const supabase = createServiceRoleClient();
  const { data: existing, error: readError } = await supabase.from("prospects").select("*").eq("host", result.host).maybeSingle();
  if (readError) return { error: isMissingTable(readError.message) ? MIGRATION_HINT : readError.message };
  const fields = { url: result.url, host: result.host, score: result.score, platform: result.platform, result, updated_at: new Date().toISOString() };
  if (existing) {
    const { data, error } = await supabase.from("prospects").update(fields).eq("id", existing.id).select("*").single();
    if (error) return { error: error.message };
    return { prospect: toProspect(data) };
  }
  const { data, error } = await supabase
    .from("prospects")
    .insert({
      ...fields,
      token: randomBytes(12).toString("base64url"),
      company: result.facts.siteName ?? null,
      email: result.facts.contactEmail ?? null,
    })
    .select("*")
    .single();
  if (error) return { error: error.message };
  return { prospect: toProspect(data) };
}
