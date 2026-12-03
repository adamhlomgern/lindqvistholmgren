import { notFound } from "next/navigation";
import { getOfferById, getSavedBlocks } from "@/lib/offers/data";
import { getProjects } from "@/lib/data/projects";
import { testimonials } from "@/lib/data/testimonials";
import { OfferEditor } from "@/components/admin/OfferEditor";

type Props = { params: Promise<{ id: string }> };

export default async function OfferEditPage({ params }: Props) {
  const { id } = await params;
  const [offer, projects, savedBlocks] = await Promise.all([getOfferById(id), getProjects(), getSavedBlocks()]);
  if (!offer) notFound();
  const cases = projects.map((p) => ({
    slug: p.slug,
    title: p.title,
    client: p.client,
    image: p.image,
    summary: p.summary,
    stats: (p.stats ?? []).slice(0, 3).map((s) => ({ value: s.value, label: s.label })),
  }));
  return <OfferEditor key={offer.updatedAt} offer={offer} cases={cases} quotes={testimonials} savedBlocks={savedBlocks} />;
}
