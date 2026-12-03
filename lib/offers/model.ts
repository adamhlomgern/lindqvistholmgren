// Offerter byggs fritt av block i valfri ordning och omfattning: från en
// prislista på en sida till ett långt projektförslag med kapitel, case,
// tidsplan, priser, tillval och villkor. Samma block visas på webben och i
// PDF:en (components/offers/OfferView, lib/pdf/OfferDocument).

export type Recurring = "engang" | "manad";

export type ChapterSection = { id: string; type: "kapitel"; title: string; lead: string };
export type TextSection = { id: string; type: "text"; title: string; body: string };
export type PriceRow = { id: string; name: string; detail: string; qty: number; unit: string; price: number };
export type PriceSection = { id: string; type: "priser"; title: string; recurring: Recurring; rows: PriceRow[]; note?: string };
export type TimelineStep = { id: string; title: string; when: string; text: string };
export type TimelineSection = { id: string; type: "tidsplan"; title: string; steps: TimelineStep[] };
export type OptionItem = { id: string; name: string; detail: string; price: number; recurring: Recurring };
export type OptionsSection = { id: string; type: "tillval"; title: string; items: OptionItem[] };
export type StatItem = { id: string; value: string; label: string };
export type StatsSection = { id: string; type: "nyckeltal"; title: string; items: StatItem[] };
export type CaseItem = { slug: string; title: string; client: string; image: string; summary: string; stats: { value: string; label: string }[] };
export type CaseSection = { id: string; type: "case"; title: string; cases: CaseItem[] };
export type QuoteSection = { id: string; type: "citat"; title: string; quote: string; name: string; role: string; avatar: string };
export type ImageSection = { id: string; type: "bild"; title: string; url: string; caption: string; size: "stor" | "medel" };
export type AboutSection = { id: string; type: "om-oss"; title: string; body: string };
export type TermsSection = { id: string; type: "villkor"; title: string; body: string };
export type NextStepsSection = { id: string; type: "nasta-steg"; title: string; body: string };
export type BreakSection = { id: string; type: "sidbrytning"; title: string };

export type OfferSection =
  | ChapterSection
  | TextSection
  | PriceSection
  | TimelineSection
  | OptionsSection
  | StatsSection
  | CaseSection
  | QuoteSection
  | ImageSection
  | AboutSection
  | TermsSection
  | NextStepsSection
  | BreakSection;
export type SectionType = OfferSection["type"];

export const offerStatuses = ["utkast", "skickad", "visad", "godkand", "nekad"] as const;
export type OfferStatus = (typeof offerStatuses)[number];
export const offerStatusLabels: Record<OfferStatus, string> = {
  utkast: "Utkast",
  skickad: "Skickad",
  visad: "Öppnad av kunden",
  godkand: "Godkänd",
  nekad: "Nekad",
};
export const offerStatusTone: Record<OfferStatus, string> = {
  utkast: "bg-ink-100 text-ink-700",
  skickad: "bg-amber-100 text-amber-800",
  visad: "bg-blue-100 text-blue-800",
  godkand: "bg-pine-100 text-pine-800",
  nekad: "bg-red-100 text-red-800",
};

export type Offer = {
  id: string;
  token: string;
  number: string;
  title: string;
  customerName: string;
  customerCompany: string | null;
  customerEmail: string | null;
  customerId: string | null;
  inquiryId: string | null;
  contactPerson: string | null;
  intro: string | null;
  validUntil: string | null;
  pricesExVat: boolean;
  coverImage: string | null;
  sections: OfferSection[];
  status: OfferStatus;
  sentAt: string | null;
  viewedAt: string | null;
  acceptedAt: string | null;
  acceptedBy: string | null;
  acceptedOptions: string[] | null;
  declinedAt: string | null;
  declineReason: string | null;
  createdAt: string;
  updatedAt: string;
};

// Blocktyper i paletten, grupperade.
export const sectionTypeLabels: Record<SectionType, { label: string; hint: string; group: "Struktur" | "Innehåll" | "Pris" | "Förtroende" }> = {
  kapitel: { label: "Kapitel", hint: "Stor rubrik som delar upp offerten", group: "Struktur" },
  text: { label: "Text", hint: "Stycken och punktlistor", group: "Innehåll" },
  bild: { label: "Bild", hint: "Från era case eller en länk", group: "Innehåll" },
  nyckeltal: { label: "Nyckeltal", hint: "Stora siffror, t.ex. 7 veckor", group: "Innehåll" },
  tidsplan: { label: "Tidsplan", hint: "Steg med tid och beskrivning", group: "Innehåll" },
  priser: { label: "Prisrader", hint: "Engång eller per månad", group: "Pris" },
  tillval: { label: "Tillval", hint: "Kunden kryssar i själv", group: "Pris" },
  case: { label: "Referenscase", hint: "Visa liknande jobb ni gjort", group: "Förtroende" },
  citat: { label: "Kundcitat", hint: "Vad en kund säger om er", group: "Förtroende" },
  "om-oss": { label: "Om oss", hint: "Ada & Malin, med bilder", group: "Förtroende" },
  "nasta-steg": { label: "Så går vi vidare", hint: "Vad händer efter ett ja", group: "Struktur" },
  villkor: { label: "Villkor", hint: "Betalning, ändringar, ägande", group: "Struktur" },
  sidbrytning: { label: "Sidbrytning", hint: "Ny sida i PDF:en", group: "Struktur" },
};

export const uid = () => Math.random().toString(36).slice(2, 10);

export const defaultTerms = `- Priserna gäller i 30 dagar från offertens datum.
- 50 % faktureras vid start och 50 % vid leverans. Betalning 30 dagar netto till bankgiro 5455-4464.
- Löpande kostnader faktureras månadsvis i förskott och kan sägas upp med en månads varsel.
- Ändringar utöver offerten görs efter överenskommelse, till 950 kr/h.
- Ni äger allt material vi tar fram när fakturan är betald.`;

export const defaultAbout = `Vi är Ada och Malin, två formgivare och utvecklare i Karlstad. Vi har hjälpt fler än 50 företag med hemsidor, grafisk profil och egna system, och ni pratar alltid direkt med oss genom hela projektet.`;

export const defaultNextSteps = `- Ni godkänner offerten här, eller hör av er om ni vill ändra något.
- Vi bokar ett uppstartsmöte inom en vecka.
- Ni får tillgång till kundportalen där ni följer arbetet och godkänner varje steg.`;

export function newSection(type: SectionType): OfferSection {
  const id = uid();
  switch (type) {
    case "kapitel":
      return { id, type, title: "Kapitel", lead: "" };
    case "text":
      return { id, type, title: "Rubrik", body: "" };
    case "priser":
      return { id, type, title: "Pris", recurring: "engang", rows: [{ id: uid(), name: "", detail: "", qty: 1, unit: "st", price: 0 }] };
    case "tidsplan":
      return { id, type, title: "Tidsplan", steps: [{ id: uid(), title: "Uppstart", when: "Vecka 1", text: "" }] };
    case "tillval":
      return { id, type, title: "Tillval", items: [{ id: uid(), name: "", detail: "", price: 0, recurring: "engang" }] };
    case "nyckeltal":
      return {
        id,
        type,
        title: "I korthet",
        items: [
          { id: uid(), value: "7 veckor", label: "från start till lansering" },
          { id: uid(), value: "1 kontakt", label: "genom hela projektet" },
        ],
      };
    case "case":
      return { id, type, title: "Liknande jobb vi har gjort", cases: [] };
    case "citat":
      return { id, type, title: "", quote: "", name: "", role: "", avatar: "" };
    case "bild":
      return { id, type, title: "", url: "", caption: "", size: "stor" };
    case "om-oss":
      return { id, type, title: "Om oss", body: defaultAbout };
    case "villkor":
      return { id, type, title: "Villkor", body: defaultTerms };
    case "nasta-steg":
      return { id, type, title: "Så går vi vidare", body: defaultNextSteps };
    case "sidbrytning":
      return { id, type, title: "Sidbrytning" };
  }
}

// Färdiga delar med text att utgå från. Infogas som vanliga block och kan
// sedan ändras fritt.
export const presets: { id: string; label: string; make: () => OfferSection[] }[] = [
  {
    id: "bakgrund",
    label: "Bakgrund och mål",
    make: () => [
      { id: uid(), type: "kapitel", title: "Bakgrund", lead: "Det här har ni berättat för oss." },
      { id: uid(), type: "text", title: "Var ni är idag", body: "Kort om företaget, hur det ser ut idag och vad som inte fungerar." },
      { id: uid(), type: "text", title: "Vad ni vill uppnå", body: "- Det viktigaste målet\n- Det näst viktigaste\n- Och så vidare" },
    ],
  },
  {
    id: "forslag",
    label: "Vårt förslag",
    make: () => [
      { id: uid(), type: "kapitel", title: "Vårt förslag", lead: "Så skulle vi lösa det, och varför." },
      { id: uid(), type: "text", title: "Lösningen", body: "Beskriv lösningen i ett par stycken.\n\n- Det ni får\n- Det ni får\n- Det ni får" },
    ],
  },
  {
    id: "process",
    label: "Tidsplan för hemsida",
    make: () => [
      {
        id: uid(),
        type: "tidsplan",
        title: "Tidsplan",
        steps: [
          { id: uid(), title: "Uppstart och workshop", when: "Vecka 1", text: "Vi går igenom mål, innehåll och funktioner tillsammans." },
          { id: uid(), title: "Design", when: "Vecka 2–3", text: "Förslag på design som ni får tycka till om." },
          { id: uid(), title: "Utveckling", when: "Vecka 4–6", text: "Vi bygger, och ni kan följa arbetet i kundportalen." },
          { id: uid(), title: "Lansering", when: "Vecka 7", text: "Test, publicering och genomgång av hur ni uppdaterar själva." },
        ],
      },
    ],
  },
  {
    id: "investering",
    label: "Investering (engång + månad)",
    make: () => [
      { id: uid(), type: "kapitel", title: "Investering", lead: "Fast pris, inga överraskningar." },
      {
        id: uid(),
        type: "priser",
        title: "Engångskostnad",
        recurring: "engang",
        rows: [
          { id: uid(), name: "Design", detail: "", qty: 1, unit: "st", price: 0 },
          { id: uid(), name: "Utveckling", detail: "", qty: 1, unit: "st", price: 0 },
        ],
      },
      { id: uid(), type: "priser", title: "Löpande", recurring: "manad", rows: [{ id: uid(), name: "Drift, uppdateringar och support", detail: "", qty: 1, unit: "mån", price: 0 }] },
    ],
  },
  { id: "avslut", label: "Om oss, nästa steg och villkor", make: () => [newSection("om-oss"), newSection("nasta-steg"), newSection("villkor")] },
];

// Startpunkt för en ny offert: lagom lite att ta bort, lätt att bygga på.
export function starterSections(): OfferSection[] {
  return [
    { id: uid(), type: "priser", title: "Det här ingår", recurring: "engang", rows: [{ id: uid(), name: "", detail: "", qty: 1, unit: "st", price: 0 }] },
    newSection("nasta-steg"),
    newSection("villkor"),
  ];
}

export const VAT = 0.25;

export function offerTotals(sections: OfferSection[], selectedOptions: string[] = []) {
  let oneTime = 0;
  let monthly = 0;
  for (const s of sections) {
    if (s.type === "priser") {
      const sum = sectionSum(s);
      if (s.recurring === "manad") monthly += sum;
      else oneTime += sum;
    }
    if (s.type === "tillval") {
      for (const item of s.items) {
        if (!selectedOptions.includes(item.id)) continue;
        if (item.recurring === "manad") monthly += Number(item.price) || 0;
        else oneTime += Number(item.price) || 0;
      }
    }
  }
  return { oneTime, monthly };
}

export const sectionSum = (s: PriceSection) => s.rows.reduce((t, r) => t + (Number(r.qty) || 0) * (Number(r.price) || 0), 0);

export const money = (n: number) => `${Math.round(n).toLocaleString("sv-SE")} kr`;

// Enkel formatering: tom rad = nytt stycke, "- " = punktlista.
export function textBlocks(body: string): ({ kind: "p"; text: string } | { kind: "ul"; items: string[] })[] {
  const out: ({ kind: "p"; text: string } | { kind: "ul"; items: string[] })[] = [];
  for (const chunk of body.split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const text = lines.filter((l) => !l.startsWith("- ")).join(" ");
    const bullets = lines.filter((l) => l.startsWith("- ")).map((l) => l.slice(2));
    if (text) out.push({ kind: "p", text });
    if (bullets.length) out.push({ kind: "ul", items: bullets });
  }
  return out;
}

// Kapitlen numreras automatiskt (01, 02 …) och blir innehållsförteckning
// när offerten är lång nog att behöva en.
export function chapters(sections: OfferSection[]) {
  return sections.filter((s): s is ChapterSection => s.type === "kapitel").map((s, i) => ({ id: s.id, number: String(i + 1).padStart(2, "0"), title: s.title }));
}

export function isExpired(offer: Pick<Offer, "validUntil" | "status">) {
  if (!offer.validUntil || offer.status === "godkand" || offer.status === "nekad") return false;
  return offer.validUntil < new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
}

export const contactAvatars: Record<string, string> = { Ada: "/images/email/ada.png", Malin: "/images/email/malin.png" };
