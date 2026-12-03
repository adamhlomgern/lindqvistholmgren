import type { AuditResult } from "@/lib/site-audit/analyze";

// Typer och etiketter för utskick, utan serverkod (används även i webbläsaren).

export const prospectStatuses = ["ny", "kontaktad", "svarat", "kund", "nej"] as const;
export type ProspectStatus = (typeof prospectStatuses)[number];
export const prospectStatusLabels: Record<ProspectStatus, string> = {
  ny: "Att kontakta",
  kontaktad: "Kontaktad",
  svarat: "Har svarat",
  kund: "Blev kund",
  nej: "Inte intresserad",
};

export type Prospect = {
  id: string;
  token: string;
  url: string;
  host: string;
  company: string | null;
  email: string | null;
  score: number | null;
  platform: string | null;
  result: AuditResult;
  status: ProspectStatus;
  notes: string | null;
  contactedAt: string | null;
  viewedAt: string | null;
  viewCount: number;
  inquiryId: string | null;
  createdAt: string;
  updatedAt: string;
};

