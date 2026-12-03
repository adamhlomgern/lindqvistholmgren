import { sourceGroup } from "@/lib/inquiries/sources";

// Säljflödet för förfrågningar. Delas av adminvyn, statistiken och
// morgonmejlet (app/api/cron/lead-digest).

export const pipelineStatuses = ["ny", "kontaktad", "mote", "offert", "vunnen", "forlorad"] as const;
export type PipelineStatus = (typeof pipelineStatuses)[number];

export const statusLabels: Record<PipelineStatus, string> = {
  ny: "Ny",
  kontaktad: "Kontaktad",
  mote: "Möte bokat",
  offert: "Offert skickad",
  vunnen: "Vunnen",
  forlorad: "Förlorad",
};

export const statusTone: Record<PipelineStatus, string> = {
  ny: "bg-lilac-100 text-plum-800",
  kontaktad: "bg-amber-100 text-amber-800",
  mote: "bg-blue-100 text-blue-800",
  offert: "bg-teal-100 text-teal-800",
  vunnen: "bg-pine-100 text-pine-800",
  forlorad: "bg-ink-100 text-ink-700",
};

export const owners = ["Ada", "Malin"] as const;

export type InquiryNote = { at: string; text: string; author?: string | null };

export type PipelineFields = {
  status: PipelineStatus;
  value: number | null;
  followUp: string | null;
  owner: string | null;
  notes: InquiryNote[];
  lostReason: string | null;
  customerId: string | null;
  contactedAt: string | null;
  statusChangedAt: string | null;
};

export function toPipeline(row: Record<string, unknown>): PipelineFields {
  const status = pipelineStatuses.includes(row.status as PipelineStatus) ? (row.status as PipelineStatus) : "ny";
  return {
    status,
    value: typeof row.value === "number" ? row.value : null,
    followUp: (row.follow_up as string | null | undefined) ?? null,
    owner: (row.owner as string | null | undefined) ?? null,
    notes: Array.isArray(row.notes) ? (row.notes as InquiryNote[]) : [],
    lostReason: (row.lost_reason as string | null | undefined) ?? null,
    customerId: (row.customer_id as string | null | undefined) ?? null,
    contactedAt: (row.contacted_at as string | null | undefined) ?? null,
    statusChangedAt: (row.status_changed_at as string | null | undefined) ?? null,
  };
}

export const isOpen = (s: PipelineStatus) => s !== "vunnen" && s !== "forlorad";

export const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });

type Lead = PipelineFields & { id: string; createdAt: string; source?: string | null; name: string };

// Vad som behöver göras nu: obesvarade (risk att bryta 24-timmarslöftet),
// påminnelser som är idag eller passerade, och Hemsidekollen-leads som
// aldrig följts upp.
export function needsAction<T extends Lead>(leads: T[], now = new Date()) {
  const t = today();
  const hours = (iso: string) => (now.getTime() - new Date(iso).getTime()) / 3600000;
  const unanswered = leads.filter((l) => l.status === "ny" && !l.source?.startsWith("hemsidekollen-rapport"));
  const overdue = leads.filter((l) => isOpen(l.status) && l.followUp && l.followUp <= t);
  const reportLeads = leads.filter((l) => l.status === "ny" && l.source === "hemsidekollen-rapport" && hours(l.createdAt) >= 72 && !overdue.includes(l));
  return { unanswered, urgent: unanswered.filter((l) => hours(l.createdAt) >= 20), overdue, reportLeads };
}

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const reached: Record<PipelineStatus, number> = { ny: 0, kontaktad: 1, mote: 2, offert: 3, vunnen: 4, forlorad: 1 };

// Statistik för en period: tratten per källa, värde, vinstandel och svarstid.
export function pipelineStats<T extends Lead>(leads: T[], days = 90, now = new Date()) {
  const since = now.getTime() - days * 86400000;
  const inPeriod = leads.filter((l) => new Date(l.createdAt).getTime() >= since);
  const won = inPeriod.filter((l) => l.status === "vunnen");
  const lost = inPeriod.filter((l) => l.status === "forlorad");
  const closed = won.length + lost.length;
  const responseHours = inPeriod.filter((l) => l.contactedAt).map((l) => (new Date(l.contactedAt!).getTime() - new Date(l.createdAt).getTime()) / 3600000);

  const bySource = new Map<string, { total: number; contacted: number; meeting: number; won: number; value: number }>();
  for (const l of inPeriod) {
    const key = sourceGroup(l.source);
    const row = bySource.get(key) ?? { total: 0, contacted: 0, meeting: 0, won: 0, value: 0 };
    row.total += 1;
    if (reached[l.status] >= 1) row.contacted += 1;
    if (reached[l.status] >= 2 && l.status !== "forlorad") row.meeting += 1;
    if (l.status === "vunnen") {
      row.won += 1;
      row.value += l.value ?? 0;
    }
    bySource.set(key, row);
  }

  const months: { label: string; total: number; won: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const ofMonth = leads.filter((l) => {
      const c = new Date(l.createdAt);
      return `${c.getFullYear()}-${c.getMonth()}` === key;
    });
    months.push({ label: d.toLocaleDateString("sv-SE", { month: "short" }), total: ofMonth.length, won: ofMonth.filter((l) => l.status === "vunnen").length });
  }

  return {
    total: inPeriod.length,
    open: leads.filter((l) => isOpen(l.status)),
    openValue: leads.filter((l) => isOpen(l.status)).reduce((s, l) => s + (l.value ?? 0), 0),
    won: won.length,
    wonValue: won.reduce((s, l) => s + (l.value ?? 0), 0),
    winRate: closed ? Math.round((won.length / closed) * 100) : null,
    medianResponseHours: median(responseHours),
    within24: responseHours.length ? Math.round((responseHours.filter((h) => h <= 24).length / responseHours.length) * 100) : null,
    bySource: [...bySource.entries()].sort((a, b) => b[1].total - a[1].total),
    months,
  };
}

export const kr = (n: number) => `${Math.round(n).toLocaleString("sv-SE")} kr`;
