import { NextRequest } from "next/server";
import { getOfferByToken } from "@/lib/offers/data";
import { renderOfferPdf } from "@/lib/pdf/render";
import { isRateLimited } from "@/lib/rate-limit";

export const maxDuration = 30;

// Kunden laddar ner offerten som PDF, med de tillval hen kryssat i
// (?tillval=id,id) eller de som godkänts.
export async function GET(request: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (isRateLimited(`offert-pdf:${ip}`, 20)) return new Response("För många nedladdningar. Vänta en stund.", { status: 429 });
  const { token } = await ctx.params;
  const offer = await getOfferByToken(token);
  if (!offer) return new Response("Offerten finns inte.", { status: 404 });
  const valid = new Set(offer.sections.flatMap((s) => (s.type === "tillval" ? s.items.map((i) => i.id) : [])));
  const selected = offer.acceptedOptions ?? (request.nextUrl.searchParams.get("tillval") ?? "").split(",").filter((id) => valid.has(id));
  try {
    const pdf = await renderOfferPdf(offer, selected);
    const name = `Offert ${offer.number} - ${offer.title}`.replace(/[\\/:*?"<>|]/g, "");
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(name)}.pdf"; filename*=UTF-8''${encodeURIComponent(name)}.pdf`,
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (error) {
    console.error("[offert/pdf] misslyckades", error);
    return new Response("PDF:en gick inte att skapa.", { status: 500 });
  }
}
