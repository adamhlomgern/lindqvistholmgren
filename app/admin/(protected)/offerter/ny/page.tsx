import { CreateOffer } from "@/components/admin/CreateOffer";

type Props = { searchParams: Promise<{ forfragan?: string }> };

export default async function NewOfferPage({ searchParams }: Props) {
  const { forfragan } = await searchParams;
  return <CreateOffer inquiryId={forfragan} />;
}
