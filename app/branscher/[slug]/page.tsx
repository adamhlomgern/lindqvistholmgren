import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Check, ChevronRight, MousePointerClick } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/motion/Reveal";
import { ServiceHero } from "@/components/sections/ServiceHero";
import { FeatureList } from "@/components/sections/FeatureList";
import { CaseSpotlight } from "@/components/sections/CaseSpotlight";
import { Testimonials } from "@/components/sections/Testimonials";
import { ToolsShowcase } from "@/components/sections/ToolsShowcase";
import { Faq } from "@/components/sections/Faq";
import { CtaBanner } from "@/components/sections/CtaBanner";
import { StartProjectButton } from "@/components/contact/StartProjectButton";
import { badgeClasses, iconTextClasses } from "@/lib/design/accents";
import { getIndustry, industries } from "@/lib/data/industries";
import { SITE_URL, areaServed, faqJsonLd, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return industries.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const industry = getIndustry((await params).slug);
  if (!industry) return {};
  return pageMetadata({ title: industry.seoTitle, description: industry.seoDescription, path: `/branscher/${industry.slug}` });
}

// En bransch: samma tjänster som annars, men berättat utifrån vardagen i
// branschen, med en demo att klicka i, case från samma håll och egna frågor.
export default async function IndustryPage({ params }: Props) {
  const industry = getIndustry((await params).slug);
  if (!industry) notFound();
  const url = `${SITE_URL}/branscher/${industry.slug}`;
  const others = industries.filter((i) => i.slug !== industry.slug);
  const breadcrumbs = [{ label: "Hem", href: "/" }, { label: "Branscher", href: "/branscher" }, { label: industry.name }];

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((b, i) => ({ "@type": "ListItem", position: i + 1, name: b.label, item: b.href ? `${SITE_URL}${b.href === "/" ? "" : b.href}` : url })),
    },
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: industry.seoTitle,
      description: industry.seoDescription,
      url,
      areaServed,
      audience: { "@type": "BusinessAudience", name: industry.name },
      provider: { "@type": "Organization", name: "Lindqvist / Holmgren", url: SITE_URL },
    },
    faqJsonLd(industry.faq),
  ].filter(Boolean);

  return (
    <>
      {jsonLd.map((data, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
      ))}
      <ServiceHero
        icon={industry.icon}
        eyebrow={`För ${industry.lower}`}
        headline={industry.headline}
        accentWord={industry.accentWord}
        description={industry.intro}
        accent={industry.accent}
        breadcrumbs={breadcrumbs}
        visual={
          <div className="overflow-hidden rounded-3xl bg-surface shadow-pop ring-1 ring-line">
            <div className="flex items-center gap-1.5 border-b border-line bg-surface-sunken px-4 py-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-ink-200" />
              <span className="h-2.5 w-2.5 rounded-full bg-ink-200" />
              <span className="h-2.5 w-2.5 rounded-full bg-ink-200" />
              <span className="ml-3 text-xs text-fg-subtle">Demo: {industry.demo.title}</span>
            </div>
            <Image src={industry.demo.image} alt={`Demon ${industry.demo.title}`} width={2560} height={1600} sizes="(min-width: 1024px) 560px, 100vw" className="h-auto w-full" priority />
          </div>
        }
      />

      {/* Känner ni igen er? */}
      <Section tone="subtle">
        <Container>
          <p className="text-sm font-medium text-fg-muted">Känner ni igen er?</p>
          <h2 className="mt-3 max-w-2xl font-display text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-fg md:text-[2.5rem]">
            Det vi oftast hör från {industry.lower}
          </h2>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {industry.pains.map((pain, i) => (
              <Reveal key={pain.title} delay={i * 0.05}>
                <div className="h-full rounded-3xl bg-surface p-7 shadow-card ring-1 ring-line">
                  <span className={`inline-flex h-9 w-9 items-center justify-center rounded-full font-display text-sm font-semibold ${badgeClasses[industry.accent]}`}>{i + 1}</span>
                  <h3 className="mt-5 font-display text-xl font-semibold tracking-[-0.015em] text-fg">{pain.title}</h3>
                  <p className="mt-2 leading-relaxed text-fg-muted">{pain.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      <FeatureList
        eyebrow="Det här bygger vi"
        title={`Hemsidor och system för ${industry.lower}`}
        intro={`Vi jobbar med ${industry.examples}. Ni väljer det ni behöver nu och bygger på när det passar.`}
        accent={industry.accent}
        features={industry.builds}
        tone="light"
      />

      {/* Demo */}
      <Section tone="pine">
        <Container className="grid items-center gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-medium text-fg-muted">
              <MousePointerClick size={16} />
              Testa själva
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-[1.08] tracking-[-0.03em] md:text-[2.5rem]">Klicka runt i {industry.demo.title}</h2>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-fg-muted">{industry.demo.text}</p>
            <ul className="mt-6 flex flex-col gap-2.5">
              {industry.demo.tryThis.map((t) => (
                <li key={t} className="flex items-start gap-3">
                  <Check size={17} strokeWidth={2.5} className="mt-0.5 shrink-0 text-lilac-300" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href={industry.demo.href}>
                Öppna demon
                <ArrowUpRight size={16} />
              </Button>
              <Button href={industry.demo.readMore} variant="secondary">
                Läs mer om {industry.demo.title}
              </Button>
            </div>
            <p className="mt-4 text-sm text-fg-muted">Inget sparas och ni behöver inget konto.</p>
          </div>
          <Reveal delay={0.1}>
            <Link href={industry.demo.href} className="block overflow-hidden rounded-3xl shadow-pop ring-1 ring-white/10 transition-transform hover:-translate-y-1">
              <Image src={industry.demo.image} alt={`Skärmbild från ${industry.demo.title}`} width={2560} height={1600} sizes="(min-width: 1024px) 600px, 100vw" className="h-auto w-full" />
            </Link>
          </Reveal>
        </Container>
      </Section>

      <CaseSpotlight industryMatch={industry.caseMatch} title={`Case från ${industry.lower}`} fallbackTitle="Case från andra småföretag" limit={2} />
      <Testimonials tone="subtle" />
      <ToolsShowcase only="kollen" eyebrow="Gratis koll av er hemsida" tone="light" />
      <Faq items={industry.faq} title={`Vanliga frågor från ${industry.lower}`} />

      {/* Andra branscher */}
      <Section tone="subtle" className="!py-16">
        <Container>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm font-medium text-fg-muted">Andra branscher</p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-fg">Vi jobbar med många typer av företag</h2>
            </div>
            <StartProjectButton trackingLocation="bransch-andra">
              Berätta om ert företag
              <ChevronRight size={16} strokeWidth={2.5} />
            </StartProjectButton>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {others.map((o) => (
              <Link key={o.slug} href={`/branscher/${o.slug}`} className="group flex items-center gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line transition-colors hover:ring-line-strong">
                <o.icon size={20} className={iconTextClasses[o.accent]} />
                <span className="flex-1 font-medium text-fg">{o.name}</span>
                <ArrowUpRight size={16} className="text-fg-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </Container>
      </Section>
      <CtaBanner />
    </>
  );
}
