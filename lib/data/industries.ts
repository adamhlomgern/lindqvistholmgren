import { CalendarCheck, ClipboardList, Clock, FileText, Globe, HardHat, Images, MapPin, MessageSquare, Palette, Phone, Pizza, Receipt, Scissors, Search, ShoppingBag, SprayCan, Star, Users, Wrench, type LucideIcon } from "lucide-react";
import type { Accent } from "@/lib/design/accents";

// Branschsidor (/branscher/[slug]): samma tjänster, men berättat utifrån
// vardagen i en viss bransch, med rätt demo och case från samma håll.
// Inga påhittade siffror: bara sådant vi faktiskt gör och har byggt.

export type Industry = {
  slug: string;
  name: string;
  // Kort form mitt i en mening: "hemsidor för {lower}".
  lower: string;
  seoTitle: string;
  seoDescription: string;
  headline: string;
  accentWord?: string;
  intro: string;
  icon: LucideIcon;
  accent: Accent;
  examples: string;
  pains: { title: string; text: string }[];
  builds: { icon: LucideIcon; title: string; description: string }[];
  demo: { title: string; href: string; readMore: string; image: string; text: string; tryThis: string[] };
  // Case som hör hit: matchas mot projektets slug, kund, bransch och rubrik.
  caseMatch: RegExp;
  faq: { question: string; answer: string }[];
};

export const industries: Industry[] = [
  {
    slug: "hantverkare",
    name: "Hantverkare & bygg",
    lower: "hantverkare och byggföretag",
    seoTitle: "Hemsida för hantverkare och byggföretag",
    seoDescription:
      "Hemsidor för VVS-firmor, elektriker, snickare, svetsare och byggföretag som vill få fler offertförfrågningar. Plus system för service, bokning och påminnelser.",
    headline: "Hemsidor som ger hantverkare fler förfrågningar.",
    accentWord: "förfrågningar",
    intro:
      "Ni är bra på ert jobb, men det syns inte alltid på nätet. Vi bygger hemsidor där kunder snabbt ser vad ni gör, var ni jobbar och hur de ber om en offert, och system som tar hand om pappersarbetet.",
    icon: HardHat,
    accent: "emerald",
    examples: "VVS, el, bygg, snickeri, måleri, svets, mark och anläggning",
    pains: [
      {
        title: "Kunderna hittar konkurrenten först",
        text: "När någon söker \"rörmokare Karlstad\" i mobilen vinner den som syns lokalt på Google och har en sida som laddar snabbt. Vi bygger för just det.",
      },
      {
        title: "Telefonen ringer mitt i jobbet",
        text: "Ett tydligt formulär för offertförfrågan, med bilder och adress, gör att ni kan svara i lugn och ro i stället för med händerna fulla.",
      },
      {
        title: "Referensjobben syns inte",
        text: "Före och efter-bilder och omdömen säljer bättre än någon text. Vi gör det enkelt att visa upp era jobb och lägga till nya själva.",
      },
    ],
    builds: [
      { icon: Globe, title: "Hemsida som säljer", description: "Tjänster, område och kontakt direkt på startsidan. Snabb i mobilen, där de flesta av era kunder letar." },
      { icon: ClipboardList, title: "Offertförfrågan med bilder", description: "Kunden beskriver jobbet, laddar upp bilder och anger adress. Ni får allt samlat i ett mejl." },
      { icon: Images, title: "Referensjobb och omdömen", description: "Ett galleri med era jobb och kundernas omdömen, som ni enkelt fyller på själva." },
      { icon: MapPin, title: "Lokal synlighet på Google", description: "Rätt struktur, Google-företagsprofil och sidor för orterna ni jobbar i, så att ni syns där kunderna söker." },
      { icon: Wrench, title: "Service och påminnelser", description: "Ett eget system som påminner kunder om service på pannor, värmepumpar eller maskiner, så att jobben kommer tillbaka av sig själva." },
    ],
    demo: {
      title: "Servicekoll",
      href: "/demo/servicekoll",
      readMore: "/demos/servicekoll",
      image: "/images/demos/screens/servicekoll.webp",
      text: "Håll koll på kundernas anläggningar och maskiner, och påminn dem automatiskt när det är dags för service. Klicka runt i demon som om det vore ert företag.",
      tryThis: ["Påminn alla kunder med försenad service med ett klick", "Boka en servicetid och se den i kalendern", "Ring, sms:a eller mejla en kund direkt från ett objekt"],
    },
    caseMatch: /rör|vvs|svets|bygg|snick|måler|elektri|plåt|anlägg/i,
    faq: [
      {
        question: "Vad behöver en hemsida för hantverkare innehålla?",
        answer:
          "Det viktigaste är att en kund på några sekunder ser vad ni gör, var ni jobbar och hur de kontaktar er. Därefter referensjobb med bilder, omdömen och ett enkelt sätt att be om offert. Mer än så behövs sällan i början.",
      },
      {
        question: "Kan vi lägga upp nya referensjobb själva?",
        answer: "Ja. Ni lägger till bilder och en kort text från mobilen eller datorn, utan att kunna något om webb.",
      },
      {
        question: "Hur syns vi på Google i vår ort?",
        answer:
          "Genom en uppdaterad Google-företagsprofil, en snabb hemsida med tydliga tjänster och orter, och omdömen från kunder. Vi sätter upp grunden när vi bygger sidan och kan hjälpa till löpande om ni vill.",
      },
      {
        question: "Jobbar ni bara med hantverkare i Karlstad?",
        answer: "Nej. Vi sitter i Karlstad och jobbar mycket i Värmland, men har kunder i hela Sverige. Allt går att sköta på distans.",
      },
      {
        question: "Kan ni bygga ett system för service och uppföljning?",
        answer:
          "Ja, det är något vi gör ofta. Testa demon Servicekoll för att se hur det kan fungera, så anpassar vi en version efter era rutiner.",
      },
    ],
  },
  {
    slug: "stad-och-service",
    name: "Städ & service",
    lower: "städ- och serviceföretag",
    seoTitle: "Hemsida för städföretag och serviceföretag",
    seoDescription:
      "Hemsidor för städfirmor, fönsterputsare, flyttfirmor och andra serviceföretag. Tydliga priser eller offert, bokning online och en profil som bygger förtroende.",
    headline: "Hemsidor som gör det lätt att boka er.",
    accentWord: "boka",
    intro:
      "Kunder som letar städning, fönsterputs eller flytthjälp jämför ofta flera företag på några minuter. Vi bygger hemsidor och grafiska profiler som gör att det är er de väljer, och som gör det enkelt att boka.",
    icon: SprayCan,
    accent: "sky",
    examples: "städ, fönsterputs, flyttstäd, flytt, trädgård, trädfällning och fastighetsservice",
    pains: [
      {
        title: "Kunden jämför tre företag samtidigt",
        text: "Den som känns tryggast och är enklast att boka vinner. Tydliga tjänster, omdömen och en snygg profil gör stor skillnad.",
      },
      {
        title: "Förfrågningar kommer in på fem olika sätt",
        text: "Sms, samtal, mejl och Facebook. Ett bokningsformulär som frågar efter rätt saker från början sparar mycket fram och tillbaka.",
      },
      {
        title: "RUT och priser skapar frågor",
        text: "Förklara hur RUT-avdraget fungerar och vad som påverkar priset direkt på sidan, så får ni färre frågor och mer kvalificerade förfrågningar.",
      },
    ],
    builds: [
      { icon: Palette, title: "Logotyp och grafisk profil", description: "En profil som syns lika bra på bilen, arbetskläderna och hemsidan, så att folk känner igen er." },
      { icon: CalendarCheck, title: "Bokning eller offert online", description: "Kunden väljer tjänst, storlek på bostaden och önskad dag. Ni får en komplett förfrågan direkt." },
      { icon: Star, title: "Omdömen som syns", description: "Kundernas omdömen lyfts fram där de gör mest nytta, nära knappen för att boka." },
      { icon: Receipt, title: "RUT förklarat enkelt", description: "En tydlig förklaring av vad kunden betalar efter RUT-avdraget, så att priset inte skrämmer i onödan." },
      { icon: Search, title: "Synas lokalt", description: "Sidor för tjänsterna och orterna ni jobbar i, och en Google-profil som är ifylld på rätt sätt." },
    ],
    demo: {
      title: "Bokad",
      href: "/demo/bokad",
      readMore: "/demos/bokad",
      image: "/images/demos/screens/bokad.webp",
      text: "Vårt bokningssystem: kunden bokar själv, ni ser dagens jobb och beläggning. Det kan anpassas för städ, fönsterputs eller andra tjänster som bokas på tid.",
      tryThis: ["Boka en tid som kund i några få steg", "Lägg in en bokning som kommit via telefon", "Se veckans beläggning som ägare"],
    },
    caseMatch: /städ|stad|fönster|puts|flytt|träd|hemsem/i,
    faq: [
      {
        question: "Kan kunderna boka direkt på hemsidan?",
        answer:
          "Ja. Antingen ett enkelt formulär där kunden skickar en förfrågan, eller ett riktigt bokningssystem med lediga tider. Vi hjälper er välja det som passar hur ni planerar jobben.",
      },
      {
        question: "Ska vi visa priser på hemsidan?",
        answer:
          "Det beror på er tjänst. Fasta priser för vanliga jobb gör det lätt att boka, medan större jobb passar bättre med offert. Ofta fungerar en kombination: \"från\"-priser och ett formulär för resten.",
      },
      {
        question: "Kan ni ta fram en logotyp och profil samtidigt som hemsidan?",
        answer: "Ja, och det blir ofta både billigare och mer enhetligt än att göra det i omgångar. Vi tar även fram material till bil, kläder och visitkort.",
      },
      {
        question: "Vi har redan en hemsida. Måste vi börja om?",
        answer: "Inte alltid. Kör den gratis Hemsidekollen först, så ser ni vad som fungerar och vad som behöver göras. Ibland räcker det att förbättra några delar.",
      },
    ],
  },
  {
    slug: "restaurang-och-cafe",
    name: "Restaurang & café",
    lower: "restauranger och caféer",
    seoTitle: "Hemsida och onlinebeställning för restauranger",
    seoDescription:
      "Hemsidor för restauranger och caféer med meny, öppettider och egen onlinebeställning utan provision per order. Byggt för mobilen, där gästerna letar.",
    headline: "Egen beställning, utan provision per order.",
    accentWord: "utan provision",
    intro:
      "Gästerna letar i mobilen: meny, öppettider och var ni ligger. Vi bygger hemsidor som svarar på det direkt, och en egen beställningssida så att fler ordrar går till er i stället för till en app som tar en del av varje köp.",
    icon: Pizza,
    accent: "coral",
    examples: "restauranger, pizzerior, caféer, food trucks och catering",
    pains: [
      {
        title: "Menyn är en gammal pdf",
        text: "En meny som är svår att läsa i mobilen får gäster att gå vidare. Vi gör menyn till en riktig sida som ni ändrar själva när något byts ut.",
      },
      {
        title: "Appar tar en del av varje order",
        text: "Med en egen beställningssida på er hemsida går hela beloppet till er, och ni äger kontakten med era gäster.",
      },
      {
        title: "Fel öppettider på nätet",
        text: "Gamla öppettider på Google och Facebook kostar gäster. Vi ser till att det är rätt överallt och lätt för er att uppdatera.",
      },
    ],
    builds: [
      { icon: Globe, title: "Hemsida med meny och öppettider", description: "Snabb i mobilen, med menyn som riktig text och bilder, inte en pdf." },
      { icon: ShoppingBag, title: "Egen onlinebeställning", description: "Gästen beställer för avhämtning eller leverans direkt på er sajt. Ordrarna landar i köket i realtid." },
      { icon: Clock, title: "Öppettider som stämmer", description: "Ändra på ett ställe. Vi kopplar ihop hemsidan och Google-profilen så att gästerna alltid ser rätt tider." },
      { icon: CalendarCheck, title: "Bordsbokning", description: "Låt gäster boka bord själva och få en bekräftelse direkt." },
      { icon: Palette, title: "Profil som syns", description: "Logotyp, menyer, skyltar och sociala medier i samma stil." },
    ],
    demo: {
      title: "Mumsa",
      href: "/demo/mumsa",
      readMore: "/demos/mumsa",
      image: "/images/demos/screens/mumsa.webp",
      text: "Vår beställningsplattform för restauranger: gästen beställer, köket ser ordern direkt och ägaren följer försäljningen. Klicka runt som gäst och som kök.",
      tryThis: ["Beställ en pizza som gäst och följ ordern live", "Byt till köksvyn och flytta ordern vidare", "Markera en rätt som slut och se den försvinna för gästen"],
    },
    caseMatch: /restaurang|café|cafe|pizz|krog|bistro|catering/i,
    faq: [
      {
        question: "Vad kostar en egen onlinebeställning jämfört med en app?",
        answer:
          "Med en egen lösning betalar ni för att bygga och driva den, men ingen provision per order. Om det lönar sig beror på hur mycket ni säljer online. Vi räknar gärna på det tillsammans med er.",
      },
      {
        question: "Kan vi ändra menyn själva?",
        answer: "Ja. Ni lägger till, ändrar priser och markerar rätter som slut från mobilen eller datorn.",
      },
      {
        question: "Fungerar det med vårt kassasystem?",
        answer: "Det beror på vilket ni har. Många kassasystem går att koppla ihop med, och annars kan ordrarna skrivas ut eller visas på en skärm i köket.",
      },
      {
        question: "Kan vi börja med bara en hemsida?",
        answer: "Absolut. Många börjar med hemsida, meny och öppettider och lägger till beställning senare.",
      },
    ],
  },
  {
    slug: "salong-och-klinik",
    name: "Salong & klinik",
    lower: "salonger och kliniker",
    seoTitle: "Hemsida och bokningssystem för salonger och kliniker",
    seoDescription:
      "Hemsidor och onlinebokning för frisörer, skönhetssalonger, kliniker, massage och PT. Kunderna bokar själva dygnet runt och ni slipper svara i telefon mitt i en behandling.",
    headline: "Låt kunderna boka själva, dygnet runt.",
    accentWord: "dygnet runt",
    intro:
      "Varje samtal mitt i en behandling är ett avbrott, och varje missat samtal kan vara en missad kund. Vi bygger hemsidor och bokning som gör att kunder bokar själva, när det passar dem.",
    icon: Scissors,
    accent: "rose",
    examples: "frisörer, skönhetssalonger, nagelsalonger, kliniker, massage, fysioterapi och PT",
    pains: [
      {
        title: "Telefonen ringer under behandlingar",
        text: "Onlinebokning gör att kunderna bokar själva, även på kvällen när ni är lediga.",
      },
      {
        title: "Uteblivna besök kostar",
        text: "Automatiska påminnelser via sms eller mejl minskar antalet kunder som glömmer bort sin tid.",
      },
      {
        title: "Det ska kännas lika proffsigt som hos er",
        text: "En hemsida som speglar känslan i salongen gör att nya kunder vågar boka första gången.",
      },
    ],
    builds: [
      { icon: CalendarCheck, title: "Bokning online", description: "Kunden väljer behandling, personal och tid. Ni ser allt i en tydlig kalender." },
      { icon: MessageSquare, title: "Påminnelser", description: "Automatiska påminnelser innan besöket, och enkla sätt för kunden att boka om." },
      { icon: Users, title: "Personal och behandlingar", description: "Visa vem som gör vad, med bilder och priser, så att kunden känner sig trygg innan första besöket." },
      { icon: FileText, title: "Presentkort och erbjudanden", description: "Sälj presentkort och kampanjer direkt på hemsidan." },
      { icon: Phone, title: "Hemsida som speglar salongen", description: "Bilder, färger och text som känns som ni, och som fungerar perfekt i mobilen." },
    ],
    demo: {
      title: "Bokad",
      href: "/demo/bokad",
      readMore: "/demos/bokad",
      image: "/images/demos/screens/bokad.webp",
      text: "Vårt bokningssystem för salonger och kliniker. Boka som kund, lägg in en telefonbokning som personal och se veckans beläggning som ägare.",
      tryThis: ["Boka en tid som kund i några få steg", "Lägg in en telefonbokning i salongens vy", "Se veckans beläggning och intäkter som ägare"],
    },
    caseMatch: /salong|klinik|frisör|skönhet|massage|naglar|fysio/i,
    faq: [
      {
        question: "Måste vi byta från vårt nuvarande bokningssystem?",
        answer:
          "Nej. Har ni ett system ni trivs med kopplar vi in det på hemsidan. Vill ni ha något eget, som ser ut som er och fungerar som ni jobbar, bygger vi det.",
      },
      {
        question: "Kan kunderna avboka och boka om själva?",
        answer: "Ja, med de regler ni bestämmer, till exempel att avbokning ska ske senast 24 timmar innan.",
      },
      {
        question: "Kan vi sälja presentkort på hemsidan?",
        answer: "Ja. Presentkort och erbjudanden går att sälja och betala direkt på sidan.",
      },
      {
        question: "Hur lång tid tar det att komma igång?",
        answer: "Det beror på omfattningen, men en hemsida med bokning brukar ta några veckor från start till lansering. Vi ger en tidsplan när vi vet vad ni behöver.",
      },
    ],
  },
];

export function getIndustry(slug: string) {
  return industries.find((i) => i.slug === slug);
}
