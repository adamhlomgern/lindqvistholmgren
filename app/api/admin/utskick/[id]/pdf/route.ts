import { NextRequest } from "next/server";
import { verifySession } from "@/lib/auth/dal";
import { getProspectById } from "@/lib/prospects/data";
import { renderAuditReportPdf } from "@/lib/pdf/render";

export const maxDuration = 30;

// Hemsidekollen-rapporten för ett företag i Utskick, som PDF att bifoga
// själv. Byggs från resultatet som sparades när sajten kördes.
export async function GET(_request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  await verifySession();
  const { id } = await ctx.params;
  const p = await getProspectById(id);
  if (!p) return new Response("Finns inte.", { status: 404 });
  try {
    const pdf = await renderAuditReportPdf(p.result, null);
    const name = `Hemsidekollen - ${p.host}`.replace(/[\\/:*?"<>|]/g, "");
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(name)}.pdf"; filename*=UTF-8''${encodeURIComponent(name)}.pdf`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[utskick/pdf] misslyckades", error);
    return new Response("PDF:en gick inte att skapa.", { status: 500 });
  }
}
