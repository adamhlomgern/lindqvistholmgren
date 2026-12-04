import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, HandHeart, Heart, Layers, Mail, MapPin, MessageCircle, Sparkles, Users, Zap } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { PageHero } from "@/components/ui/PageHero";
import { GlassCard } from "@/components/ui/GlassCard";
import { AccentBadge } from "@/components/ui/AccentBadge";
import { Tag } from "@/components/ui/Tag";
import { FacebookIcon, InstagramIcon } from "@/components/ui/SocialIcons";
import type { Accent } from "@/lib/design/accents";
import { CtaBanner } from "@/components/sections/CtaBanner";
import { Reveal } from "@/components/motion/Reveal";
import { contactInfo, businessInfo, paymentInfo, socialLinks } from "@/lib/data/site-info";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Om oss – Ada och Malin, webbyrå i Karlstad", description: "Vi är Ada och Malin, formgivare och utvecklare i Karlstad. Två personer som gör allt själva, från design och text till kod, system och support.", path: "/om-oss" });

const team: {
  name: string;
  role: string;
  bio: string;
  avatar: string;
  tags: string[];
  accent: Accent;
}[] = [
  {
    name: "Ada",
    role: "Utveckling, marknadsföring & grafisk formgivning",
    bio: "Utvecklare med bakgrund inom grafisk formgivning och tryckteknik. Sköter det mesta av marknadsföringen och är lite allt i allo.",
    avatar: "/images/lindqvist-holmgren/ada-avatar-done.png",
    tags: ["Utveckling", "Marknadsföring", "Grafisk formgivning", "Tryckteknik"],
    accent: "emerald",
  },
  {
    name: "Malin",
    role: "Utveckling, UX & digital design",
    bio: "Utbildad digital designer och UX:are med fokus på backend och användarupplevelse. Också behörig förskollärare, ifall det skulle behövas.",
    avatar: "/images/lindqvist-holmgren/malin-avataar-done.png",
    tags: ["Utveckling", "UX-design", "Digital design", "Backend"],
    accent: "peach",
  },
];

const values = [
  {
    icon: Users,
    title: "Ingen mellanhand",
    description: "Ni pratar alltid direkt med den som faktiskt gör jobbet — Ada eller Malin.",
  },
  {
    icon: Sparkles,
    title: "Skräddarsytt",
    description: "Inga mallar eller genvägar. Varje projekt byggs utifrån era behov.",
  },
  {
    icon: MapPin,
    title: "Karlstad, hela Sverige",
    description: "Bas i Karlstad, men vi jobbar med kunder i hela landet på distans.",
  },
];

const whySmall = [
  { icon: MessageCircle, title: "En kontakt hela vägen", text: "Ni behöver inte förklara samma sak för en säljare, en projektledare och en utvecklare." },
  { icon: Layers, title: "Design och kod i samma händer", text: "Det som ser bra ut i skissen fungerar också i mobilen, eftersom samma personer gör båda." },
  { icon: Zap, title: "Korta beslutsvägar", text: "En ändring tar en dag, inte ett möte. Vi kan svara snabbt eftersom vi vet var allt finns." },
  { icon: HandHeart, title: "Vi finns kvar efteråt", text: "Vi tar hand om det vi byggt, och ni vet alltid vem ni ska ringa." },
];

const howWeWork = [
  { title: "Ett första samtal", text: "Ni berättar vad ni behöver och vi ställer frågor. Det kostar inget och ni förbinder er inte till något." },
  { title: "Förslag och offert", text: "Ni får ett tydligt förslag med vad som ingår, tidsplan och pris, och kan godkänna det digitalt." },
  { title: "Vi bygger, ni följer med", text: "I vår kundportal ser ni hur det går, godkänner steg och skriver till oss när ni vill." },
  { title: "Lansering och efteråt", text: "Vi lanserar, följer upp att allt fungerar och finns kvar för support och vidareutveckling." },
];

export default function OmOssPage() {
  return (
    <>
      <PageHero
        icon={Heart}
        eyebrow="Om oss"
        title="Två personer. Ett gemensamt hantverk."
        description="Vi är inte en stor byrå med projektledare och mellanhänder — vi är två frilansare som driver Lindqvist / Holmgren tillsammans, med bas i Karlstad. Ni pratar alltid direkt med den som faktiskt gör jobbet, och vi lägger stolthet i att leverera något genomarbetat, oavsett hur stort eller litet projektet är."
      />
      <Section tone="light" className="pt-4 md:pt-6">
        <Container>
          <div className="grid gap-6 md:grid-cols-2">
            {team.map((person, index) => (
              <Reveal key={person.name} delay={index * 0.1}>
                <article className="overflow-hidden rounded-3xl bg-surface shadow-card ring-1 ring-line">
                  <div className={`relative flex h-80 items-end justify-center overflow-hidden ${index === 0 ? "bg-lilac-200" : "bg-amber-100"}`}>
                    <span
                      aria-hidden
                      className={`absolute -right-10 -top-10 h-56 w-56 rounded-full ${index === 0 ? "bg-lilac-300" : "bg-amber-200"}`}
                    />
                    <div className="relative h-72 w-60">
                      <Image src={person.avatar} alt={person.name} fill sizes="240px" className="object-contain object-bottom" />
                    </div>
                  </div>
                  <div className="p-8">
                    <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-fg">{person.name}</h2>
                    <p className="mt-1 text-fg-muted">{person.role}</p>
                    <p className="mt-5 leading-relaxed text-fg">{person.bio}</p>
                    <div className="mt-6 flex flex-wrap gap-2">
                      {person.tags.map((tag) => (
                        <Tag key={tag}>{tag}</Tag>
                      ))}
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      {/* Varför två personer */}
      <Section tone="subtle">
        <Container className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div>
            <p className="text-sm font-medium text-fg-muted">Varför en liten byrå</p>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-fg md:text-[2.5rem]">Ni får hela kedjan, utan att något tappas på vägen.</h2>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-fg-muted">
              Mellan oss två täcker vi design, utveckling, system och marknadsföring. Det betyder att den som ritar er logotyp också vet hur den ska fungera på hemsidan, och att den som bygger hemsidan vet hur den ska synas på Google.
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {whySmall.map((item) => (
              <li key={item.title} className="rounded-3xl bg-surface p-6 shadow-card ring-1 ring-line">
                <item.icon size={20} className="text-primary" />
                <h3 className="mt-4 font-display text-lg font-semibold text-fg">{item.title}</h3>
                <p className="mt-1.5 leading-relaxed text-fg-muted">{item.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      {/* Så går ett samarbete till */}
      <Section tone="light">
        <Container>
          <p className="text-sm font-medium text-fg-muted">Att jobba med oss</p>
          <h2 className="mt-3 max-w-2xl font-display text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-fg md:text-[2.5rem]">Så går ett samarbete till</h2>
          <ol className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {howWeWork.map((step, i) => (
              <li key={step.title} className="relative rounded-3xl bg-surface-sunken p-6 ring-1 ring-line">
                <span className="font-display text-3xl font-semibold text-lilac-400">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 font-display text-lg font-semibold text-fg">{step.title}</h3>
                <p className="mt-1.5 leading-relaxed text-fg-muted">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/tjanster" className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-sm font-medium text-fg ring-1 ring-line hover:ring-line-strong">
              Våra tjänster <ArrowUpRight size={15} />
            </Link>
            <Link href="/branscher" className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-sm font-medium text-fg ring-1 ring-line hover:ring-line-strong">
              Branscher vi jobbar med <ArrowUpRight size={15} />
            </Link>
            <Link href="/projekt" className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-sm font-medium text-fg ring-1 ring-line hover:ring-line-strong">
              Kundcase <ArrowUpRight size={15} />
            </Link>
            <Link href="/allmanna-villkor" className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-sm font-medium text-fg ring-1 ring-line hover:ring-line-strong">
              Allmänna villkor <ArrowUpRight size={15} />
            </Link>
          </div>
        </Container>
      </Section>

      <Section tone="pine">
        <Container>
          <p className="text-sm font-medium text-fg-muted">Det vi står för</p>
          <ol className="mt-8 divide-y divide-line border-y border-line">
            {values.map((value, index) => (
              <li key={value.title}>
                <Reveal delay={index * 0.08} className="grid gap-3 py-10 md:grid-cols-[6rem_1fr_1fr] md:items-baseline md:gap-10">
                  <span className="font-display text-lg font-semibold tabular-nums text-highlight">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] md:text-5xl">{value.title}</h2>
                  <p className="max-w-md text-lg leading-relaxed text-fg-muted">{value.description}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </Container>
      </Section>
      <Section tone="olive">
        <Container>
          <div className="grid gap-4 sm:grid-cols-2">
            <GlassCard accent="emerald">
              <AccentBadge icon={Mail} accent="emerald" />
              <h2 className="mt-4 font-display text-lg font-semibold text-fg">Kontakta oss</h2>
              <ul className="mt-3 flex flex-col gap-2 text-sm text-fg-muted">
                <li>
                  E-post:{" "}
                  <a
                    href={`mailto:${contactInfo.email}`}
                    className="text-fg transition-colors hover:text-primary"
                  >
                    {contactInfo.email}
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <MessageCircle size={16} strokeWidth={2} className="text-primary" />
                  WhatsApp:{" "}
                  <a
                    href={contactInfo.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-fg transition-colors hover:text-primary"
                  >
                    {contactInfo.whatsapp}
                  </a>
                </li>
              </ul>
              <div className="mt-4 flex items-center gap-3">
                <a
                  href={socialLinks.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Lindqvist / Holmgren på Facebook"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-fg/5 text-fg-muted transition-colors hover:bg-fg/10 hover:text-primary"
                >
                  <FacebookIcon size={16} strokeWidth={2} />
                </a>
                <a
                  href={socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Lindqvist / Holmgren på Instagram"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-fg/5 text-fg-muted transition-colors hover:bg-fg/10 hover:text-primary"
                >
                  <InstagramIcon size={16} strokeWidth={2} />
                </a>
              </div>
            </GlassCard>
            <GlassCard accent="peach">
              <AccentBadge icon={MapPin} accent="peach" />
              <h2 className="mt-4 font-display text-lg font-semibold text-fg">Företagsuppgifter</h2>
              <p className="mt-1 text-xs text-fg-subtle">
                Två enskilda firmor som samarbetar under varumärket Lindqvist / Holmgren.
              </p>
              <ul className="mt-3 flex flex-col gap-2 text-sm text-fg-muted">
                <li>Adress: {contactInfo.address}</li>
                <li>Bankgiro: {paymentInfo.bankgiro}</li>
                <li>
                  {businessInfo.ada.name} — Org.nr: {businessInfo.ada.orgNumber}
                  <span className="block text-xs text-fg-subtle">
                    Momsreg.nr: {businessInfo.ada.vatNumber}
                  </span>
                </li>
                <li>
                  {businessInfo.malin.name} — Org.nr: {businessInfo.malin.orgNumber}
                </li>
              </ul>
            </GlassCard>
          </div>
        </Container>
      </Section>
      <CtaBanner />
    </>
  );
}
