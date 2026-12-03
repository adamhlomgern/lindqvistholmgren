import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/lib/auth/dal";
import { AuditError, auditSite } from "@/lib/site-audit/audit";
import { upsertProspect } from "@/lib/prospects/data";

// Kör Hemsidekollen på en sajt och sparar den som utskick. Bara för inloggad
// admin; webbläsaren kör en adress i taget så att inget tar för lång tid.
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  await verifySession();
  let url: unknown;
  try {
    ({ url } = await request.json());
  } catch {
    return NextResponse.json({ error: "Ogiltig förfrågan." }, { status: 400 });
  }
  if (typeof url !== "string" || !url.trim() || url.length > 300) return NextResponse.json({ error: "Ogiltig adress." }, { status: 400 });

  try {
    const result = await auditSite(url);
    const saved = await upsertProspect(result);
    if (saved.error) return NextResponse.json({ error: saved.error }, { status: 500 });
    return NextResponse.json({ prospect: saved.prospect });
  } catch (error) {
    if (error instanceof AuditError) return NextResponse.json({ error: error.message }, { status: 422 });
    console.error("[utskick] Oväntat fel", error);
    return NextResponse.json({ error: "Något gick fel när vi kollade sajten." }, { status: 500 });
  }
}
