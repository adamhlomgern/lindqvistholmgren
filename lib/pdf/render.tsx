import { renderToBuffer } from "@react-pdf/renderer";
import { getInvoiceById } from "@/lib/data/invoices";
import { getBillingEntityById, getBankAccountById } from "@/lib/data/billing";
import { InvoiceDocument } from "@/lib/pdf/InvoiceDocument";
import { AuditReportDocument } from "@/lib/pdf/AuditReportDocument";
import { OfferDocument } from "@/lib/pdf/OfferDocument";
import { loadPdfImage } from "@/lib/pdf/images";
import type { Offer } from "@/lib/offers/model";
import type { AuditResult } from "@/lib/site-audit/analyze";
import type { GoogleResult } from "@/lib/site-audit/pagespeed";

export async function renderInvoicePdf(id: string): Promise<Buffer> {
  const invoice = await getInvoiceById(id);
  if (!invoice) {
    throw new Error("Fakturan kunde inte hittas.");
  }

  const [billingEntity, bankAccount] = await Promise.all([
    getBillingEntityById(invoice.billingEntityId),
    getBankAccountById(invoice.bankAccountId),
  ]);

  return renderToBuffer(
    <InvoiceDocument invoice={invoice} billingEntity={billingEntity} bankAccount={bankAccount} />,
  );
}

export async function renderAuditReportPdf(result: AuditResult, google: GoogleResult | null): Promise<Buffer> {
  return renderToBuffer(<AuditReportDocument result={result} google={google} date={new Date()} />);
}

// Offerten som PDF. Bilderna (försättsbild, case, bildblock, citat) hämtas
// och görs om i förväg; en bild som inte går att hämta hoppas bara över.
export async function renderOfferPdf(offer: Offer, selected: string[]): Promise<Buffer> {
  const sources = new Set<string>();
  if (offer.coverImage) sources.add(offer.coverImage);
  for (const s of offer.sections) {
    if (s.type === "bild" && s.url) sources.add(s.url);
    if (s.type === "case") s.cases.forEach((c) => c.image && sources.add(c.image));
    if (s.type === "citat" && s.avatar) sources.add(s.avatar);
  }
  const entries = await Promise.all([...sources].slice(0, 20).map(async (src) => [src, await loadPdfImage(src, src === offer.coverImage ? 1600 : 1000)] as const));
  const images = Object.fromEntries(entries.filter(([, buf]) => buf)) as Record<string, Buffer>;
  return renderToBuffer(<OfferDocument offer={offer} images={images} selected={selected} />);
}
