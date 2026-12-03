import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { after } from "next/server";
import Image from "next/image";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { getProspectByToken, recordProspectView } from "@/lib/prospects/data";
import { ActionPlan, AllChecks, FactsStrip, Previews, ReportHero, TechStack } from "@/components/tools/audit/Report";
import { AuditLead } from "@/components/tools/audit/Sidebar";
import { CallbackButton } from "@/components/contact/CallbackDialog";

// Personlig Hemsidekollen-rapport som vi skickat till ett företag (Admin →
// Utskick). Inte indexerad. Första visningen syns i admin.
export const metadata: Metadata = {
  title: "Er rapport från Hemsidekollen",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ forhandsvisning?: string }> };

export default async function ProspectReportPage({ params, searchParams }: Props) {
  const [{ token }, { forhandsvisning }] = await Promise.all([params, searchParams]);
  const prospect = await getProspectByToken(token);
  if (!prospect) notFound();
  if (!forhandsvisning) after(() => recordProspectView(prospect));
  const { result } = prospect;
  const name = prospect.company || result.host;
  const date = new Date(result.checkedAt).toLocaleDateString("sv-SE", { day: "numeric", month: "long" });

  return (
    <Section tone="light" className="pb-20 pt-10 md:pt-14">
      <Container>
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex shrink-0">
            {["ada", "malin"].map((n, i) => (
              <span key={n} className={`relative h-14 w-14 overflow-hidden rounded-full ring-4 ring-canvas ${i ? "-ml-4" : ""}`}>
                <Image src={`/images/email/${n}.png`} alt={n === "ada" ? "Ada" : "Malin"} fill sizes="56px" className="object-cover" />
              </span>
            ))}
          </div>
          <div>
            <p className="text-sm text-fg-muted">Hej {name}! · {date}</p>
            <h1 className="font-display text-3xl font-semibold tracking-[-0.03em] text-fg md:text-4xl">Vi har gått igenom er hemsida</h1>
            <p className="mt-1 max-w-2xl text-fg-muted">
              Här är hela genomgången från Hemsidekollen, med det som ger mest effekt först och hur man fixar varje punkt. Hör gärna av er om ni vill
              att vi tittar på det tillsammans.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <ReportHero result={result} />
          <FactsStrip result={result} />
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8">
          <div className="min-w-0 space-y-12">
            <ActionPlan result={result} />
            <div className="space-y-4 lg:hidden">
              <AuditLead result={result} rival={null} source="utskick-rapport" />
            </div>
            <Previews result={result} />
            <TechStack result={result} />
            <AllChecks result={result} />
          </div>
          <aside className="hidden lg:block">
            <div className="sticky top-24 space-y-4">
              <AuditLead result={result} rival={null} source="utskick-rapport" />
              <div className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line">
                <p className="font-medium text-fg">Hellre prata direkt?</p>
                <p className="mt-1 text-sm text-fg-muted">15 minuter i telefon, helt utan krav.</p>
                <CallbackButton
                  location="utskick-rapport-ring"
                  className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-fg text-sm font-medium text-canvas"
                />
              </div>
            </div>
          </aside>
        </div>
      </Container>
    </Section>
  );
}
