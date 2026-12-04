import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { badgeClasses } from "@/lib/design/accents";
import { industries } from "@/lib/data/industries";

// Genvägar till branschsidorna, för den som hellre utgår från sin bransch
// än från en tjänst.
export function IndustryStrip({ tone = "light", title = "Eller utgå från er bransch" }: { tone?: "light" | "subtle"; title?: string }) {
  return (
    <Section tone={tone} className="!py-16 md:!py-20">
      <Container>
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-medium text-fg-muted">Branscher</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-fg md:text-3xl">{title}</h2>
          </div>
          <Link href="/branscher" className="inline-flex items-center gap-1.5 text-sm font-semibold text-fg">
            Alla branscher
            <ArrowUpRight size={15} />
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {industries.map((industry) => (
            <Link key={industry.slug} href={`/branscher/${industry.slug}`} className="group flex h-full flex-col rounded-2xl bg-surface p-4 shadow-card sm:p-5 ring-1 ring-line transition-shadow hover:shadow-pop">
              <span className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${badgeClasses[industry.accent]}`}>
                <industry.icon size={17} />
              </span>
              <span className="mt-3 flex items-start justify-between gap-2 font-display text-[15px] font-semibold leading-snug text-fg sm:mt-4 sm:text-lg">
                {industry.name}
                <ArrowUpRight size={16} className="mt-0.5 shrink-0 text-fg-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
              <span className="mt-1 hidden text-sm leading-relaxed text-fg-muted sm:block">{industry.examples.charAt(0).toUpperCase() + industry.examples.slice(1)}</span>
            </Link>
          ))}
        </div>
      </Container>
    </Section>
  );
}
