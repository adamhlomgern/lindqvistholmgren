import { notFound } from "next/navigation";
import { getOfferById } from "@/lib/offers/data";
import { OfferEditor } from "@/components/admin/OfferEditor";

type Props = { params: Promise<{ id: string }> };

export default async function OfferEditPage({ params }: Props) {
  const { id } = await params;
  const offer = await getOfferById(id);
  if (!offer) notFound();
  return <OfferEditor key={offer.updatedAt} offer={offer} />;
}
