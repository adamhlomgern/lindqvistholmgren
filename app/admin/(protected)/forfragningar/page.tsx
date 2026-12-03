import { getInquiries } from "@/lib/data/inquiries";
import { InquiryPipeline } from "@/components/admin/InquiryPipeline";

// Säljflödet: alla förfrågningar från sajten, formulären och verktygen, som
// tavla, lista och statistik (components/admin/InquiryPipeline).
export default async function AdminInquiriesPage() {
  const inquiries = await getInquiries();

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-fg">Förfrågningar</h1>
      <p className="mt-1 max-w-2xl text-sm text-fg-muted">
        Flytta förfrågningar genom säljflödet, sätt värde och påminnelser och se vilka knappar och verktyg som ger affärer.
        Varje morgon kommer ett mejl med det som behöver följas upp.
      </p>
      <div className="mt-6">
        <InquiryPipeline inquiries={inquiries} />
      </div>
    </div>
  );
}
