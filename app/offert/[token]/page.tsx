import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { getOfferByToken, recordOfferView } from "@/lib/offers/data";
import { OfferView } from "@/components/offers/OfferView";

// Offerten som kunden får länk till. Inte indexerad. Första visningen av en
// skickad offert syns i admin ("Öppnad av kunden").
export const metadata: Metadata = {
  title: "Offert",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ forhandsvisning?: string }> };

export default async function OfferPage({ params, searchParams }: Props) {
  const [{ token }, { forhandsvisning }] = await Promise.all([params, searchParams]);
  const offer = await getOfferByToken(token);
  if (!offer) notFound();
  const preview = Boolean(forhandsvisning) || offer.status === "utkast";
  if (!preview && !offer.viewedAt) after(() => recordOfferView(offer));
  return <OfferView offer={offer} preview={preview} />;
}
