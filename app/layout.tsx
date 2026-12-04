import type { Metadata } from "next";
import { Geist, Poppins } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { ProjectInquiryProvider } from "@/components/contact/ProjectInquiryContext";
import { CookieConsentProvider } from "@/components/consent/CookieConsentProvider";
import { CookieBanner } from "@/components/consent/CookieBanner";
import { AnalyticsGate } from "@/components/consent/AnalyticsGate";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Rubriker (font-display / font-heading i globals.css).
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://lindqvistholmgren.se"),
  title: {
    default: "Webbyrå i Karlstad för hemsidor och system — Lindqvist / Holmgren",
    template: "%s — Lindqvist / Holmgren",
  },
  description:
    "Hemsidor, webbshoppar och egna system för företag. Vi är Ada och Malin i Karlstad. Testa er hemsida gratis och få svar inom 24 timmar.",
  keywords: [
    "webbyrå Karlstad",
    "webbdesign",
    "digital marknadsföring",
    "hemsida företag",
    "grafisk design",
    "affärssystem",
    "systemutveckling Karlstad",
    "Värmland",
  ],
  authors: [{ name: "Lindqvist / Holmgren" }],
  openGraph: {
    type: "website",
    locale: "sv_SE",
    siteName: "Lindqvist / Holmgren",
    title: "Lindqvist / Holmgren — Hemsidor och system i Karlstad",
    description:
      "Hemsidor, webbshoppar och egna system för företag. Ni pratar alltid direkt med Ada och Malin.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: "Lindqvist / Holmgren",
  url: "https://lindqvistholmgren.se",
  logo: "https://lindqvistholmgren.se/images/lindqvist-holmgren/lindqvist-holmgren-full-logo.svg",
  image: "https://lindqvistholmgren.se/opengraph-image",
  description:
    "Vi är två frilansare i Karlstad som hjälper småföretag i hela Sverige med webb, design, egna affärssystem och digital marknadsföring.",
  email: "info@lindqvistholmgren.se",
  telephone: "+46703394053",
  areaServed: [
    { "@type": "City", name: "Karlstad" },
    { "@type": "AdministrativeArea", name: "Värmlands län" },
    { "@type": "Country", name: "Sverige" },
  ],
  address: {
    "@type": "PostalAddress",
    streetAddress: "Frödingshöjd 36",
    addressLocality: "Karlstad",
    addressCountry: "SE",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="sv"
      className={`${geistSans.variable} ${poppins.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-canvas text-fg">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <CookieConsentProvider>
          <ProjectInquiryProvider>
            <SiteChrome>{children}</SiteChrome>
          </ProjectInquiryProvider>
          <CookieBanner />
          {process.env.NODE_ENV === "production" && <AnalyticsGate />}
        </CookieConsentProvider>
        <Analytics />
      </body>
    </html>
  );
}
