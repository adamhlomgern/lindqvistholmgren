// Offerter byggs av block i valfri ordning, så att en offert kan vara en
// enkel prislista för ett designjobb eller ett långt projektförslag med
// bakgrund, lösning, tidsplan, priser, tillval och villkor.

export type Recurring = "engang" | "manad";

export type TextSection = { id: string; type: "text"; title: string; body: string };
export type PriceRow = { id: string; name: string; detail: string; qty: number; unit: string; price: number };
export type PriceSection = { id: string; type: "priser"; title: string; recurring: Recurring; rows: PriceRow[] };
export type TimelineStep = { id: string; title: string; when: string; text: string };
export type TimelineSection = { id: string; type: "tidsplan"; title: string; steps: TimelineStep[] };
export type OptionItem = { id: string; name: string; detail: string; price: number; recurring: Recurring };
export type OptionsSection = { id: string; type: "tillval"; title: string; items: OptionItem[] };
export type AboutSection = { id: string; type: "om-oss"; title: string; body: string };
export type TermsSection = { id: string; type: "villkor"; title: string; body: string };

export type OfferSection = TextSection | PriceSection | TimelineSection | OptionsSection | AboutSection | TermsSection;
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

export const sectionTypeLabels: Record<SectionType, { label: string; hint: string }> = {
  text: { label: "Text", hint: "Bakgrund, mål, lösning eller vad ni vill" },
  priser: { label: "Prisrader", hint: "Engångskostnad eller per månad" },
  tidsplan: { label: "Tidsplan", hint: "Steg med tid och beskrivning" },
  tillval: { label: "Tillval", hint: "Kunden kan själv kryssa i" },
  "om-oss": { label: "Om oss", hint: "Ada & Malin, med bilder" },
  villkor: { label: "Villkor", hint: "Betalning, ändringar, ägande" },
};

export const uid = () => Math.random().toString(36).slice(2, 10);

export const defaultTerms = `- Priserna gäller i 30 dagar från offertens datum.
- 50 % faktureras vid start och 50 % vid leverans. Betalning 30 dagar netto till bankgiro 5455-4464.
- Löpande kostnader faktureras månadsvis i förskott och kan sägas upp med en månads varsel.
- Ändringar utöver offerten görs efter överenskommelse, till 950 kr/h.
- Ni äger allt material vi tar fram när fakturan är betald.`;

export const defaultAbout = `Vi är Ada och Malin, två formgivare och utvecklare i Karlstad. Vi har hjälpt fler än 50 företag med hemsidor, grafisk profil och egna system, och ni pratar alltid direkt med oss genom hela projektet.`;

export function newSection(type: SectionType): OfferSection {
  const id = uid();
  switch (type) {
    case "text":
      return { id, type, title: "Rubrik", body: "" };
    case "priser":
      return { id, type, title: "Pris", recurring: "engang", rows: [{ id: uid(), name: "", detail: "", qty: 1, unit: "st", price: 0 }] };
    case "tidsplan":
      return { id, type, title: "Tidsplan", steps: [{ id: uid(), title: "Uppstart", when: "Vecka 1", text: "" }] };
    case "tillval":
      return { id, type, title: "Tillval", items: [{ id: uid(), name: "", detail: "", price: 0, recurring: "engang" }] };
    case "om-oss":
      return { id, type, title: "Om oss", body: defaultAbout };
    case "villkor":
      return { id, type, title: "Villkor", body: defaultTerms };
  }
}

export type TemplateId = "litet" | "stort" | "tom";
export const templates: Record<TemplateId, { label: string; text: string }> = {
  litet: { label: "Litet jobb", text: "Kort intro, prisrader och villkor. Passar logga, trycksaker och mindre ändringar." },
  stort: { label: "Stort projekt", text: "Bakgrund, lösning, tidsplan, engångs- och månadskostnad, tillval, om oss och villkor." },
  tom: { label: "Tom offert", text: "Börja från noll och lägg till de block ni behöver." },
};

export function templateSections(template: TemplateId): OfferSection[] {
  if (template === "tom") return [];
  if (template === "litet")
    return [
      {
        id: uid(),
        type: "priser",
        title: "Det här ingår",
        recurring: "engang",
        rows: [
          { id: uid(), name: "Design", detail: "Två förslag och två omgångar ändringar", qty: 1, unit: "st", price: 0 },
          { id: uid(), name: "Leverans", detail: "Färdiga filer för webb och tryck", qty: 1, unit: "st", price: 0 },
        ],
      },
      newSection("villkor"),
    ];
  return [
    { id: uid(), type: "text", title: "Bakgrund", body: "Vad ni har berättat om ert företag och vad ni behöver hjälp med." },
    { id: uid(), type: "text", title: "Vårt förslag", body: "Hur vi skulle lösa det, och varför.\n\n- Det viktigaste ni får\n- Det näst viktigaste\n- Och så vidare" },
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
    { id: uid(), type: "tillval", title: "Tillval", items: [{ id: uid(), name: "", detail: "", price: 0, recurring: "engang" }] },
    newSection("om-oss"),
    newSection("villkor"),
  ];
}

export const VAT = 0.25;

// Summeringar: engång och per månad, inklusive valda tillval.
export function offerTotals(sections: OfferSection[], selectedOptions: string[] = []) {
  let oneTime = 0;
  let monthly = 0;
  for (const s of sections) {
    if (s.type === "priser") {
      const sum = s.rows.reduce((t, r) => t + (Number(r.qty) || 0) * (Number(r.price) || 0), 0);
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

// Enkel "markdown": tomma rader delar stycken, rader som börjar med "- "
// blir punktlistor.
export function textBlocks(body: string): ({ kind: "p"; text: string } | { kind: "ul"; items: string[] })[] {
  const out: ({ kind: "p"; text: string } | { kind: "ul"; items: string[] })[] = [];
  for (const chunk of body.split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    if (lines.every((l) => l.startsWith("- "))) out.push({ kind: "ul", items: lines.map((l) => l.slice(2)) });
    else {
      const bullets = lines.filter((l) => l.startsWith("- "));
      const text = lines.filter((l) => !l.startsWith("- ")).join(" ");
      if (text) out.push({ kind: "p", text });
      if (bullets.length) out.push({ kind: "ul", items: bullets.map((l) => l.slice(2)) });
    }
  }
  return out;
}

export function isExpired(offer: Pick<Offer, "validUntil" | "status">) {
  if (!offer.validUntil || offer.status === "godkand" || offer.status === "nekad") return false;
  return offer.validUntil < new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
}
