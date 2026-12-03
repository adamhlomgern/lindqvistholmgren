import { getInquiry } from "@/lib/data/inquiries";
import { NewOfferPicker } from "@/components/admin/NewOfferPicker";
import { BackLink } from "@/components/admin/BackLink";

type Props = { searchParams: Promise<{ forfragan?: string }> };

export default async function NewOfferPage({ searchParams }: Props) {
  const { forfragan } = await searchParams;
  const inquiry = forfragan ? await getInquiry(forfragan) : null;
  return (
    <div>
      <BackLink href="/admin/offerter" label="Offerter" />
      <h1 className="font-display text-2xl font-semibold text-fg">Ny offert</h1>
      <p className="mt-1 text-sm text-fg-muted">Välj en start. Ni kan lägga till, ta bort och flytta block efteråt.</p>
      <div className="mt-6">
        <NewOfferPicker inquiryId={inquiry?.id} inquiryName={inquiry?.name} />
      </div>
    </div>
  );
}
