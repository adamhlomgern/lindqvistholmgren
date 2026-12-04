import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Building2, ChevronRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal } from "@/components/motion/Reveal";
import { StartProjectButton } from "@/components/contact/StartProjectButton";
import { CtaBanner } from "@/components/sections/CtaBanner";
import { badgeClasses } from "@/lib/design/accents";
import { industries } from "@/lib/data/industries";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Hemsidor och system för er bransch",
  description:
    "Hemsidor, bokning, beställning och egna system för hantverkare, städ- och serviceföretag, restauranger, caféer, salonger och kliniker. Testa en demo för er bransch.",
  path: "/branscher",
});

export default function IndustriesPage() {
  return (
    <>
      <Section tone="light" className="pb-12 pt-12 md:pb-16 md:pt-16">
        <Container>
          <Breadcrumbs items={[{ label: "Hem", href: "/" }, { label: "Branscher" }]} />
          <div className="mt-8 max-w-3xl">
            <Eyebrow icon={Building2}>Branscher</Eyebrow>
            <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-fg md:text-5xl">Byggt för hur er bransch faktiskt jobbar.</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-fg-muted">
              En hantverkare behöver inte samma sak som en restaurang. Välj er bransch, så ser ni vad vi brukar bygga, en demo att klicka i och case från liknande företag.
            </p>
          </div>
        </Container>
      </Section>
      <Section tone="subtle" className="!pt-12">
        <Container className="grid gap-5 md:grid-cols-2">
          {industries.map((industry, i) => (
            <Reveal key={industry.slug} delay={i * 0.05}>
              <Link href={`/branscher/${industry.slug}`} className="group flex h-full flex-col overflow-hidden rounded-3xl bg-surface shadow-card ring-1 ring-line transition-shadow hover:shadow-pop">
                <div className="relative aspect-[16/9] overflow-hidden bg-surface-sunken">
                  <Image src={industry.demo.image} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]" />
                </div>
                <div className="flex flex-1 flex-col p-7">
                  <span className={`inline-flex h-10 w-10 items-center justify-center rounded-full ${badgeClasses[industry.accent]}`}>
                    <industry.icon size={19} />
                  </span>
                  <h2 className="mt-4 font-display text-2xl font-semibold tracking-[-0.02em] text-fg">{industry.name}</h2>
                  <p className="mt-2 flex-1 leading-relaxed text-fg-muted">{industry.seoDescription}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 font-semibold text-fg">
                    Se vad vi bygger för {industry.lower}
                    <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </Container>
        <Container className="mt-10">
          <div className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-surface p-7 ring-1 ring-line md:flex-row md:items-center">
            <div>
              <p className="font-display text-xl font-semibold text-fg">Hittar ni inte er bransch?</p>
              <p className="mt-1 text-fg-muted">Vi jobbar med alla typer av småföretag. Berätta vad ni gör, så föreslår vi var vi skulle börja.</p>
            </div>
            <StartProjectButton trackingLocation="branscher-ovrigt">
              Berätta om ert företag
              <ChevronRight size={16} strokeWidth={2.5} />
            </StartProjectButton>
          </div>
        </Container>
      </Section>
      <CtaBanner />
    </>
  );
}
