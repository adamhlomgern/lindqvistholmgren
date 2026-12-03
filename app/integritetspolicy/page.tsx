import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { LegalSections, type LegalSection } from "@/components/legal/LegalSections";

export const metadata: Metadata = {
  title: "Integritetspolicy",
  description:
    "Så samlar, använder och skyddar Lindqvist / Holmgren dina personuppgifter när du kontaktar oss, använder våra gratisverktyg eller skickar en projektförfrågan.",
  alternates: {
    canonical: "/integritetspolicy",
  },
};

const sections: LegalSection[] = [
  {
    title: "Vem är personuppgiftsansvarig",
    body: [
      "Lindqvist / Holmgren, Karlstad, är personuppgiftsansvarig för de personuppgifter som samlas in via den här webbplatsen. Har du frågor om hur vi hanterar dina uppgifter når du oss på info@lindqvistholmgren.se.",
    ],
  },
  {
    title: "Vilka uppgifter vi samlar in",
    body: [
      "När du använder kontaktformuläret eller skickar en projektförfrågan sparar vi de uppgifter du själv fyller i: namn, e-postadress, eventuellt företag och telefonnummer, samt beskrivningen av ditt projekt, budget och önskad tidsram.",
      "När du ber oss ringa upp sparar vi namn, telefonnummer och när det passar dig.",
      "Vi sparar också vilken sida och vilken knapp eller vilket verktyg förfrågan kom ifrån, så att vi vet vad på sajten som fungerar. Det kopplas inte ihop med något annat om dig.",
      "Vi samlar inte in fler uppgifter än vad som behövs för att kunna svara på din förfrågan.",
    ],
  },
  {
    title: "Hemsidekollen och Sajtbyggaren",
    body: [
      "När du kör Hemsidekollen hämtar vår server den hemsida du skriver in, och adressen skickas till Googles tjänst PageSpeed Insights som mäter hur snabb sidan är. Det är bara adressen som skickas, inga uppgifter om dig. Vi sparar inte resultatet.",
      "Ber du om rapporten som PDF skickar vi den till e-postadressen du anger. Adressen och den kollade sajten sparas då som en förfrågan, så att vi kan höra av oss med ett erbjudande om en genomgång. Vill du inte bli kontaktad räcker det att svara på mejlet, så tar vi bort uppgifterna.",
      "Sajtbyggaren körs helt i din webbläsare. Dina val sparas bara i adressen till sidan, och skickas till oss först om du själv skickar en förfrågan.",
    ],
  },
  {
    title: "Varför vi behandlar uppgifterna",
    body: [
      "Uppgifterna används för att kunna kontakta dig, besvara din förfrågan, skicka det du bett om (till exempel en rapport) och ge dig ett relevant förslag. Den rättsliga grunden är berättigat intresse: att kunna bedriva vår verksamhet och svara på förfrågningar som du själv initierat.",
      "Vi skickar inga nyhetsbrev och säljer aldrig uppgifterna vidare till tredje part.",
    ],
  },
  {
    title: "Var uppgifterna lagras",
    body: [
      "Uppgifterna lagras hos vår databasleverantör Supabase, som agerar personuppgiftsbiträde åt oss. Sajten drivs hos Vercel. Endast Lindqvist / Holmgren har tillgång till uppgifterna via ett lösenordsskyddat admingränssnitt.",
      "När en förfrågan kommer in får vi en kopia som e-post, och du får en bekräftelse. E-posten skickas via vår e-postleverantör.",
    ],
  },
  {
    title: "Hur länge vi sparar uppgifterna",
    body: [
      "Förfrågningar sparas så länge som krävs för att kunna hantera dialogen med dig, och som längst 24 månader om det inte blir något samarbete. Vill du att vi tar bort dina uppgifter tidigare är det bara att höra av dig, se kontaktuppgifter nedan.",
    ],
  },
  {
    title: "Cookies",
    body: [
      "I vår administrationspanel (/admin) används en teknisk sessionscookie för att hålla dig inloggad — den är nödvändig för att funktionen ska fungera och kräver inte samtycke.",
      "Vi använder Google Analytics för besöksstatistik. De cookies som krävs för det sätts bara om du aktivt godkänner det i cookie-bannern som visas vid ditt första besök — annars laddas Google Analytics inte alls. Du kan när som helst ändra ditt val via länken \"Cookie-inställningar\" i sidfoten.",
    ],
  },
  {
    title: "Dina rättigheter",
    body: [
      "Du har rätt att begära ett utdrag av vilka uppgifter vi har om dig, få felaktiga uppgifter rättade, begära radering, invända mot behandlingen eller be om att den begränsas. Du har också rätt att lämna klagomål till Integritetsskyddsmyndigheten (IMY) om du anser att vi hanterar dina uppgifter felaktigt.",
    ],
  },
  {
    title: "Kontakt",
    body: ["Frågor om den här policyn eller dina uppgifter skickas till info@lindqvistholmgren.se."],
  },
];

export default function IntegritetspolicyPage() {
  return (
    <>
      <PageHero
        icon={ShieldCheck}
        eyebrow="Integritetspolicy"
        title="Så hanterar vi dina uppgifter"
        description="Vi tror på att vara tydliga med vilka uppgifter vi samlar in, varför, och hur du kan påverka det. Senast uppdaterad 3 december 2026."
      />
      <LegalSections sections={sections} />
    </>
  );
}
