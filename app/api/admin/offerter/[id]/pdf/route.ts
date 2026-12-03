import { NextRequest } from "next/server";
import { verifySession } from "@/lib/auth/dal";
import { getOfferById } from "@/lib/offers/data";
import { renderOfferPdf } from "@/lib/pdf/render";

export const maxDuration = 30;

// Ladda ner offerten som PDF från admin (samma PDF som kunden får).
export async function GET(_request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  await verifySession();
  const { id } = await ctx.params;
  const offer = await getOfferById(id);
  if (!offer) return new Response("Offerten finns inte.", { status: 404 });
  try {
    const pdf = await renderOfferPdf(offer, offer.acceptedOptions ?? []);
    const name = `Offert ${offer.number} - ${offer.title}`.replace(/[\\/:*?"<>|]/g, "");
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(name)}.pdf"; filename*=UTF-8''${encodeURIComponent(name)}.pdf`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[offert/pdf] misslyckades", error);
    return new Response("PDF:en gick inte att skapa.", { status: 500 });
  }
}
