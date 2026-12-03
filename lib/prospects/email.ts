import { actionPlan, type AuditResult } from "@/lib/site-audit/analyze";

// Personligt mejlutkast till ett företag vi kört Hemsidekollen på. Ni
// skickar det själva: från systemet, eget mejlprogram eller kopierat.
// Rapporten följer med som länk, bifogad PDF eller båda.
export type ReportDelivery = "lank" | "pdf" | "bada";
// Svensk genitiv: "Bergs Bygg AB:s", "Torgkrogens", "Lunds", "bergsbygg.se:s".
export function genitive(name: string) {
  const n = name.trim();
  // Förkortningar (AB), domäner (.se) och siffror får kolon.
  if (/[A-ZÅÄÖ]{2,}$/.test(n) || /\.[a-z]{2,}$/i.test(n) || /\d$/.test(n)) return `${n}:s`;
  if (/[sxz]$/i.test(n)) return n;
  return `${n}s`;
}

export function prospectEmail({
  result,
  company,
  reportUrl,
  sender,
  delivery = "lank",
}: {
  result: AuditResult;
  company: string | null;
  reportUrl: string;
  sender: string;
  delivery?: ReportDelivery;
}) {
  const top = actionPlan(result).ranked.slice(0, 3);
  // Börja med något de gör bra, men bara sådant som faktiskt betyder något.
  const praise = ["viewport", "https", "contact", "ttfb", "title", "reviews", "indexable"];
  const good = praise.map((id) => result.checks.find((c) => c.id === id && c.status === "good")).find(Boolean);
  const praiseText: Record<string, string> = {
    viewport: "sajten fungerar bra i mobilen",
    https: "sajten är säker med HTTPS",
    contact: "det är lätt att kontakta er",
    ttfb: "servern svarar snabbt",
    title: "sidtiteln är bra skriven",
    reviews: "ni visar omdömen från kunder",
    indexable: "Google hittar sidan",
  };
  const name = company?.trim() || result.host;
  const subject = `${result.host}: ${top.length} saker som kan ge er fler kunder`;
  const body = [
    "Hej!",
    "",
    `Jag heter ${sender} och driver webbyrån Lindqvist / Holmgren i Karlstad tillsammans med ${sender === "Ada" ? "Malin" : "Ada"}. Vi gick igenom ${genitive(name)} hemsida med vårt verktyg Hemsidekollen${good ? `, och ${praiseText[good.id]}` : ""}. Sajten fick ${result.score} av 100.`,
    "",
    top.length ? "Det här tror vi skulle ge mest effekt:" : "Vi hittade inget stort att anmärka på, snyggt!",
    ...top.map((c, i) => `${i + 1}. ${c.label}: ${c.detail}`),
    "",
    ...(delivery === "pdf"
      ? ["Hela genomgången, med förklaringar och hur man fixar varje punkt, har jag bifogat som PDF.", ""]
      : delivery === "bada"
        ? ["Hela genomgången, med förklaringar och hur man fixar varje punkt, har jag bifogat som PDF. Den finns också här:", reportUrl, ""]
        : ["Hela genomgången, med förklaringar och hur man fixar varje punkt, finns här:", reportUrl, ""]),
    "Vill ni att vi tittar på det tillsammans? 15 minuter i telefon, helt utan krav. Svara bara på det här mejlet.",
    "",
    "Vänliga hälsningar",
    `${sender}, Lindqvist / Holmgren`,
    "070-339 40 53 · lindqvistholmgren.se",
    "",
    "PS. Vill ni inte få fler mejl från oss räcker det att svara \"nej tack\".",
  ].join("\n");
  return { subject, body };
}
