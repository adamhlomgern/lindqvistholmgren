import { ChevronRight, Mail } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { CtaReassurance } from "@/components/ui/CtaReassurance";
import { StartProjectButton } from "@/components/contact/StartProjectButton";
import { CallbackButton } from "@/components/contact/CallbackDialog";

// Avslutande CTA på de flesta sidor. Tre vägar: den guidade förfrågan (för den
// som vet ungefär vad hen vill ha), bli uppringd (för den som hellre pratar)
// och ett vanligt mejl. Trygghetstexten tar bort den vanligaste tveksamheten.
export function CtaBanner() {
  return (
    <Section tone="light" className="py-16 md:py-20">
      <Container>
        <div className="tone-pine flex flex-col gap-10 rounded-3xl p-8 sm:p-12 md:flex-row md:items-end md:justify-between md:p-14">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-semibold leading-[1.08] tracking-[-0.03em] md:text-5xl">
              Har ni ett projekt på gång? <span className="text-highlight">Hör av er.</span>
            </h2>
            <p className="mt-4 text-lg text-fg-muted">
              Skriv några rader om vad ni behöver. Vi svarar inom ett dygn med frågor eller ett förslag.
            </p>
            <CtaReassurance className="mt-6" />
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row md:flex-col">
            <StartProjectButton trackingLocation="cta-banner">
              Få ett förslag
              <ChevronRight size={16} strokeWidth={2.5} />
            </StartProjectButton>
            <CallbackButton
              location="cta-banner-ring-upp"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-medium text-fg ring-1 ring-inset ring-fg/25 transition-colors hover:bg-fg/[0.06]"
            />
            <a href="mailto:info@lindqvistholmgren.se" className="inline-flex items-center justify-center gap-1.5 text-sm text-fg-muted hover:text-fg">
              <Mail size={14} strokeWidth={2.25} />
              eller mejla oss
            </a>
          </div>
        </div>
      </Container>
    </Section>
  );
}
