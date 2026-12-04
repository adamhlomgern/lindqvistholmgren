import type { Metadata } from "next";
import { Hero } from "@/components/sections/Hero";
import { LogoCarousel } from "@/components/sections/LogoCarousel";
import { Services } from "@/components/sections/Services";
import { SystemsShowcase } from "@/components/sections/SystemsShowcase";
import { CaseSpotlight } from "@/components/sections/CaseSpotlight";
import { ToolsShowcase } from "@/components/sections/ToolsShowcase";
import { Process } from "@/components/sections/Process";
import { Testimonials } from "@/components/sections/Testimonials";
import { AboutTeaser } from "@/components/sections/AboutTeaser";
import { Faq } from "@/components/sections/Faq";
import { CtaBanner } from "@/components/sections/CtaBanner";
import { pageMetadata } from "@/lib/seo";
import { IndustryStrip } from "@/components/sections/IndustryStrip";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({ title: "Webbyrå i Karlstad för hemsidor och system — Lindqvist / Holmgren", description: "Webbyrå i Karlstad som bygger hemsidor, webbshoppar, grafiska profiler och egna system åt företag. Ni pratar direkt med Ada och Malin. Svar inom 24 timmar.", path: "/", absoluteTitle: true });

export default function Home() {
  return (
    <>
      <Hero />
      <LogoCarousel />
      <Services />
      <IndustryStrip tone="subtle" title="Vi bygger för hur er bransch jobbar" />
      <SystemsShowcase />
      <CaseSpotlight title="Några av våra case" />
      <ToolsShowcase eyebrow="Våra verktyg" />
      <Testimonials tone="light" />
      <Process tone="subtle" />
      <AboutTeaser />
      <Faq />
      <CtaBanner />
    </>
  );
}
