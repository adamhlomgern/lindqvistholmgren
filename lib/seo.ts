import type { Metadata } from "next";

// Gemensam metadata för publika sidor: titel, beskrivning, kanonisk adress
// och delningskort (Open Graph/Twitter). Sidans openGraph ersätter
// layoutens helt i Next, så siteName och locale måste följa med här.
export const SITE_URL = "https://lindqvistholmgren.se";
export const SITE_NAME = "Lindqvist / Holmgren";

export function pageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
  type = "website",
}: {
  title: string;
  description: string;
  path: string;
  absoluteTitle?: boolean;
  type?: "website" | "article";
}): Metadata {
  const url = `${SITE_URL}${path === "/" ? "" : path}`;
  const shareTitle = absoluteTitle ? title : `${title} — ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: url || SITE_URL },
    openGraph: { type, locale: "sv_SE", siteName: SITE_NAME, url: url || SITE_URL, title: shareTitle, description },
    twitter: { card: "summary_large_image", title: shareTitle, description },
  };
}

// Var vi verkar: bas i Karlstad, kunder i Värmland och resten av Sverige.
export const areaServed = [
  { "@type": "City", name: "Karlstad" },
  { "@type": "AdministrativeArea", name: "Värmlands län" },
  { "@type": "Country", name: "Sverige" },
];

export function faqJsonLd(items: { question: string; answer: string }[] | undefined) {
  if (!items?.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })),
  };
}
