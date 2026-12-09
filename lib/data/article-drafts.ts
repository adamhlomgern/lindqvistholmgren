import type { ArticleIconKey } from "@/lib/types";

// Färdigskrivna artikelutkast som kan importeras till Kunskapsbanken från
// admin (knappen "Importera utkast"). De läggs in som utkast och publiceras
// först när någon läst igenom dem. Utkast vars slug redan finns hoppas över,
// så importen går att köra flera gånger utan dubbletter.
//
// Texterna är medvetet allmänna: inga priser, inga påhittade siffror och
// inga löften om enskilda kunder. Länkarna pekar på befintliga tjänste- och
// branschsidor.

export type ArticleDraft = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  icon: ArticleIconKey;
  seoTitle: string;
  metaDescription: string;
  content: string;
};

const html = (strings: TemplateStringsArray, ...values: unknown[]) =>
  String.raw({ raw: strings }, ...values)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("");

export const articleDrafts: ArticleDraft[] = [
  {
    slug: "wordpress-eller-egenbyggd-hemsida",
    title: "WordPress eller egenbyggd hemsida?",
    excerpt: "Båda kan bli bra. Så väljer ni utifrån vem som ska uppdatera sajten, vad den ska göra och hur länge den ska hålla.",
    category: "Webb",
    tags: ["WordPress", "Hemsida", "Teknikval"],
    icon: "git-compare",
    seoTitle: "WordPress eller egenbyggd hemsida – så väljer ni rätt",
    metaDescription: "WordPress eller en egenbyggd hemsida? Vi går igenom skillnaderna i uppdatering, underhåll, säkerhet och flexibilitet så att ni kan välja rätt för ert företag.",
    content: html`
      <p>En av de första frågorna vi får är om hemsidan ska byggas i WordPress eller kodas från grunden. Svaret beror mindre på tekniken och mer på hur ni jobbar: vem som ska uppdatera sajten, vad den ska klara av och hur ofta den kommer att ändras.</p>
      <h2>När WordPress passar bra</h2>
      <p>WordPress driver en stor del av alla webbplatser i världen. Det betyder att det finns gott om tillägg, teman och utvecklare som kan systemet. För många företag är det ett tryggt val.</p>
      <ul>
        <li><strong>Ni vill uppdatera själva.</strong> Texter, bilder, nyheter och nya sidor går att ändra utan att kunna kod.</li>
        <li><strong>Ni behöver vanliga funktioner.</strong> Kontaktformulär, blogg, enklare webbshop med WooCommerce och liknande finns färdigt.</li>
        <li><strong>Ni vill inte vara bundna till en leverantör.</strong> Eftersom så många kan WordPress är det lätt att byta byrå om det skulle behövas.</li>
      </ul>
      <p>Baksidan är underhållet. WordPress, teman och tillägg behöver uppdateras regelbundet, annars blir sajten långsam och sårbar. Det är inte svårt, men det måste göras. Läs mer om hur vi sköter <a href="/tjanster/support/underhall-wordpress">underhåll av WordPress</a>.</p>
      <h2>När en egenbyggd hemsida passar bättre</h2>
      <p>En egenbyggd sajt kodas för just ert behov. Den har inga tillägg som behöver hållas uppdaterade och blir ofta väldigt snabb.</p>
      <ul>
        <li><strong>Sajten ska göra något utöver det vanliga.</strong> Till exempel bokning, kundinloggning, offertförfrågningar med prisberäkning eller koppling till andra system.</li>
        <li><strong>Prestanda är viktigt.</strong> En sajt utan onödiga tillägg laddar snabbt, vilket både besökare och Google uppskattar.</li>
        <li><strong>Innehållet ändras sällan, eller ni vill att vi sköter ändringarna.</strong> Då behövs inget stort redigeringsverktyg.</li>
      </ul>
      <p>Det går också att kombinera: en egenbyggd sajt med ett enkelt redigeringsverktyg för de delar ni vill kunna ändra själva.</p>
      <h2>Frågorna som avgör</h2>
      <table>
        <tr><th>Fråga</th><th>Lutar åt WordPress</th><th>Lutar åt egenbyggt</th></tr>
        <tr><td>Vem uppdaterar innehållet?</td><td>Ni själva, ofta</td><td>Vi, eller sällan</td></tr>
        <tr><td>Vad ska sajten göra?</td><td>Visa upp, informera, sälja enkelt</td><td>Boka, räkna, logga in, koppla ihop</td></tr>
        <tr><td>Hur viktigt är det att kunna byta leverantör?</td><td>Mycket</td><td>Mindre, om koden är väldokumenterad</td></tr>
        <tr><td>Hur mycket underhåll orkar ni med?</td><td>Lite, med ett underhållsavtal</td><td>Lite, det finns mindre att uppdatera</td></tr>
      </table>
      <h2>Vårt råd</h2>
      <p>Börja i vad sajten ska åstadkomma, inte i tekniken. Beskriv vad besökarna ska kunna göra och vem som ska sköta den i vardagen, så blir valet oftast tydligt. Är ni osäkra hjälper vi gärna till att resonera, det kostar ingenting att fråga.</p>
      <p>Läs mer om hur vi <a href="/tjanster/webb/bygga-hemsida-foretag">bygger hemsidor för företag</a> eller om vår erfarenhet som <a href="/tjanster/webb/wordpress-byra">WordPress-byrå</a>.</p>
    `,
  },
  {
    slug: "byta-webbyra-utan-att-tappa-placeringar",
    title: "Byta webbyrå utan att tappa placeringar på Google",
    excerpt: "En checklista för att flytta hemsida, domän och e-post till en ny byrå utan att kunderna märker något, och utan att Google tappar bort er.",
    category: "SEO",
    tags: ["Byta webbyrå", "SEO", "Flytt", "Domän"],
    icon: "handshake",
    seoTitle: "Byta webbyrå utan att tappa Google-placeringar – checklista",
    metaDescription: "Ska ni byta webbyrå? Följ vår checklista för domän, e-post, inloggningar och omdirigeringar så att ni behåller era placeringar på Google.",
    content: html`
      <p>Att byta webbyrå känns ofta krångligare än det är. Det som avgör om flytten går smidigt är att ni har koll på vad ni äger, och att adresserna på den gamla sajten tas om hand när den nya går live.</p>
      <h2>1. Ta reda på vad ni äger</h2>
      <p>Innan ni säger upp något, se till att ni har tillgång till det här. Står något i byråns namn, be att få det överfört till ert företag.</p>
      <ul>
        <li><strong>Domänen.</strong> Vem är registrerad innehavare och var administreras den?</li>
        <li><strong>DNS.</strong> Var pekas domänen och e-posten, och vem har inloggningen?</li>
        <li><strong>E-posten.</strong> Ligger den hos byrån, hos ett webbhotell eller hos till exempel Google eller Microsoft?</li>
        <li><strong>Hemsidan.</strong> Har ni rätt till koden, texterna och bilderna? Finns en säkerhetskopia?</li>
        <li><strong>Konton.</strong> Google Search Console, Google Analytics, Google Företagsprofil och eventuella annonskonton ska ligga på er, inte på byrån.</li>
      </ul>
      <h2>2. Spara den gamla sajtens adresser</h2>
      <p>Google har lärt sig vilka adresser på er sajt som svarar på vilka sökningar. Om de adresserna försvinner när den nya sajten lanseras tappar ni placeringar.</p>
      <p>Gör därför en lista över alla sidor på den gamla sajten innan något ändras. Sajtkartan (ofta på <em>/sitemap.xml</em>) och Search Console är bra källor. Titta särskilt på vilka sidor som får mest besök från Google.</p>
      <h2>3. Omdirigera allt som byter adress</h2>
      <p>Varje gammal adress som inte finns kvar ska skickas vidare till den nya sidan som motsvarar den, med en permanent omdirigering (301). Då förstår Google att sidan har flyttat, och besökare som har sparat en gammal länk hamnar rätt.</p>
      <blockquote>Den vanligaste orsaken till tappade placeringar efter en ny hemsida är gamla adresser som slutar fungera.</blockquote>
      <h2>4. Behåll det som fungerar</h2>
      <p>Har en sida bra placeringar, var försiktig med att ta bort dess text eller byta rubrik helt. Förbättra gärna, men behåll ämnet och de ord som folk söker på.</p>
      <h2>5. Kontrollera efter lansering</h2>
      <ul>
        <li>Skicka in den nya sajtkartan i Search Console.</li>
        <li>Testa ett urval gamla adresser och se att de hamnar rätt.</li>
        <li>Håll koll på fel och besök i Search Console de första veckorna.</li>
        <li>Kontrollera att formulär, e-post och eventuell mätning fungerar.</li>
      </ul>
      <p>Det är normalt att placeringarna rör sig lite den första tiden efter en flytt. Med omdirigeringar på plats brukar de stabilisera sig.</p>
      <h2>Vill ni ha hjälp?</h2>
      <p>Vi tar gärna hand om hela flytten, från att reda ut vem som äger vad till omdirigeringar och uppföljning. Läs mer om hur det går till att <a href="/tjanster/support/byta-webbyra">byta webbyrå till oss</a>, eller <a href="/verktyg">testa er nuvarande sajt gratis</a> först.</p>
    `,
  },
  {
    slug: "eget-bokningssystem-eller-fardig-tjanst",
    title: "Eget bokningssystem eller färdig bokningstjänst?",
    excerpt: "Färdiga bokningstjänster räcker långt för många. Här är tecknen på att det är dags för ett eget system som är byggt efter hur ni jobbar.",
    category: "System",
    tags: ["Bokning", "System", "Automation"],
    icon: "layers",
    seoTitle: "Eget bokningssystem eller färdig tjänst? Så väljer ni",
    metaDescription: "Ska ni använda en färdig bokningstjänst eller bygga ett eget bokningssystem? Fördelar, nackdelar och tecknen på att det är dags att bygga eget.",
    content: html`
      <p>Online-bokning sparar tid för både er och kunderna. Frågan är om en färdig tjänst räcker, eller om ni behöver ett system som är byggt efter just ert sätt att jobba.</p>
      <h2>Fördelarna med en färdig tjänst</h2>
      <ul>
        <li><strong>Snabbt igång.</strong> Ni skapar ett konto, lägger in tjänster och tider, och kan ta emot bokningar samma dag.</li>
        <li><strong>Inget att underhålla.</strong> Leverantören sköter drift och uppdateringar.</li>
        <li><strong>Beprövat.</strong> Påminnelser, avbokning och betalning finns ofta färdigt.</li>
      </ul>
      <p>För en salong, klinik eller verksamhet med tydliga tjänster och tider är en färdig tjänst ofta ett bra första steg.</p>
      <h2>Tecken på att det är dags för något eget</h2>
      <ul>
        <li><strong>Ni anpassar er efter systemet</strong> i stället för tvärtom, och bokningarna kräver manuella justeringar.</li>
        <li><strong>Bokningen hänger ihop med annat</strong>, som offerter, arbetsordrar, resurser, fordon eller lokaler, och det sköts i separata verktyg.</li>
        <li><strong>Ni har flera steg</strong>, till exempel förfrågan, bedömning, prisförslag och sedan bokning.</li>
        <li><strong>Avgifterna växer</strong> med antal bokningar, användare eller platser.</li>
        <li><strong>Ni vill äga kundrelationen</strong>, med er egen design, era egna mejl och era egna kunddata.</li>
      </ul>
      <h2>Vad ett eget system kan göra</h2>
      <p>Ett eget bokningssystem byggs efter era regler. Det kan till exempel räkna fram tider utifrån vad som ska göras, ta hänsyn till restid mellan jobb, skicka påminnelser i er ton och lägga bokningen direkt i en kundportal där kunden ser sina ärenden.</p>
      <p>Det kan också växa stegvis: börja med bokningen, och bygg till fakturaunderlag, statistik eller kundinloggning när behovet finns.</p>
      <h2>Så kan ni tänka</h2>
      <p>Börja gärna med en färdig tjänst om den täcker 80 procent av behovet. När den börjar kosta mer tid än den sparar är det läge att titta på ett eget system. Skriv ner hur en bokning går till i dag, steg för steg. Det är det bästa underlaget, oavsett vilket ni väljer.</p>
      <p>Läs mer om hur vi bygger <a href="/tjanster/automation/bokningssystem">bokningssystem</a> och <a href="/tjanster/automation/kundportal">kundportaler</a>, eller testa våra <a href="/demos">demos</a> för att se hur det kan se ut.</p>
    `,
  },
  {
    slug: "hemsida-for-hantverkare",
    title: "Hemsida för hantverkare: det här ska finnas med",
    excerpt: "Kunder som letar hantverkare vill snabbt se vad ni gör, var ni jobbar och hur de når er. Så bygger ni en sida som ger fler förfrågningar.",
    category: "Webb",
    tags: ["Hantverkare", "Hemsida", "Lokal SEO"],
    icon: "mouse-pointer-click",
    seoTitle: "Hemsida för hantverkare – det här ska finnas med",
    metaDescription: "Vad ska en hemsida för hantverkare innehålla? Tjänster, område, referenser, tydlig kontakt och lokal synlighet på Google. En checklista för VVS, el, bygg och måleri.",
    content: html`
      <p>De flesta som letar efter en rörmokare, elektriker eller snickare gör det i mobilen, ofta när något redan har gått sönder. De vill snabbt veta tre saker: gör ni det jag behöver, jobbar ni där jag bor, och hur når jag er?</p>
      <h2>1. Tydliga tjänster</h2>
      <p>Skriv vad ni gör med de ord kunderna använder. "Byte av blandare", "badrumsrenovering" och "laddbox till villa" säger mer än "VVS-tjänster". Ge gärna de viktigaste tjänsterna en egen sida, så att Google kan visa rätt sida för rätt sökning.</p>
      <h2>2. Var ni jobbar</h2>
      <p>Skriv ut orterna ni täcker. Det hjälper kunden att se att ni är rätt firma, och det hjälper Google att visa er i lokala sökningar som "elektriker Karlstad".</p>
      <h2>3. Kontakt som går att använda i mobilen</h2>
      <ul>
        <li>Ett telefonnummer som går att trycka på direkt.</li>
        <li>Ett kort formulär där kunden kan beskriva jobbet och bifoga bilder.</li>
        <li>Besked om när ni svarar, till exempel "vi återkommer inom en arbetsdag".</li>
      </ul>
      <h2>4. Bevis på att ni gör bra jobb</h2>
      <p>Bilder från riktiga uppdrag, gärna före och efter, säger mer än stockfoton. Lägg till omdömen från kunder och nämn certifieringar, behörigheter och försäkringar som är relevanta för er bransch.</p>
      <h2>5. Svar på vanliga frågor</h2>
      <p>Hur går ett uppdrag till? Kan man få ROT-avdrag? Gör ni akuta jobb? Korta svar på frågor ni ofta får minskar antalet samtal och gör det lättare för kunden att välja er.</p>
      <h2>6. Google Företagsprofil</h2>
      <p>För lokala sökningar är företagsprofilen på Google minst lika viktig som hemsidan. Se till att den har rätt tjänster, område, öppettider och bilder, och att den länkar till sajten. Läs mer om <a href="/tjanster/seo/google-foretagsprofil">Google Företagsprofil</a>.</p>
      <h2>7. Snabb och enkel</h2>
      <p>En sida som laddar långsamt i mobilen tappar besökare. Håll bilderna lätta och designen enkel, så att det viktigaste syns direkt.</p>
      <h2>Mer än en hemsida</h2>
      <p>Många hantverksfirmor har nytta av mer än en hemsida, till exempel ett enkelt system för serviceärenden, arbetsordrar och påminnelser. Läs mer på vår sida för <a href="/branscher/hantverkare">hantverkare och bygg</a>, eller <a href="/verktyg">testa er nuvarande sajt gratis</a>.</p>
    `,
  },
  {
    slug: "jamfora-offerter-pa-hemsida",
    title: "Så jämför ni offerter på en ny hemsida",
    excerpt: "Två offerter på samma hemsida kan skilja sig mycket. Här är frågorna som gör det lättare att jämföra, och att se vad som faktiskt ingår.",
    category: "Webb",
    tags: ["Offert", "Hemsida", "Inköp"],
    icon: "wallet",
    seoTitle: "Så jämför ni offerter på en ny hemsida",
    metaDescription: "Offerterna på er nya hemsida skiljer sig åt? Här är frågorna att ställa om innehåll, ägande, underhåll och support så att ni jämför rätt saker.",
    content: html`
      <p>Det är vanligt att offerter på samma hemsida skiljer sig mycket åt. Oftast beror det inte på att någon tar för mycket betalt, utan på att offerterna innehåller olika saker. Här är frågorna som gör dem jämförbara.</p>
      <h2>Vad ingår i själva bygget?</h2>
      <ul>
        <li><strong>Design.</strong> Är det en färdig mall som anpassas, eller en design som tas fram för er?</li>
        <li><strong>Antal sidor och mallar.</strong> Hur många olika sidtyper ingår, och vad händer om ni behöver fler?</li>
        <li><strong>Texter och bilder.</strong> Skriver ni själva, eller ingår textarbete och bildval?</li>
        <li><strong>Funktioner.</strong> Formulär, bokning, webbshop, flerspråkighet och kopplingar till andra system.</li>
      </ul>
      <h2>Vad ingår för att synas?</h2>
      <p>En snygg sajt som ingen hittar gör inte mycket nytta. Fråga om grundläggande sökmotoroptimering ingår: sidtitlar, beskrivningar, sajtkarta, snabb laddning och omdirigeringar från en eventuell gammal sajt.</p>
      <h2>Vem äger vad?</h2>
      <p>Kontrollera att domänen, innehållet och helst koden blir ert. Fråga också vad som händer om ni vill byta leverantör senare. Kan sajten flyttas, eller är den låst till byråns plattform?</p>
      <h2>Vad kostar det efteråt?</h2>
      <ul>
        <li>Drift och webbhotell.</li>
        <li>Uppdateringar och säkerhet.</li>
        <li>Ändringar och support, ingår några timmar eller debiteras allt löpande?</li>
        <li>Licenser för tillägg, teman eller plattformar.</li>
      </ul>
      <p>En offert som ser billig ut kan bli dyrare över några år om allt efter lanseringen kostar extra, och tvärtom.</p>
      <h2>Hur går arbetet till?</h2>
      <p>Hur många omgångar med ändringar ingår? Vem är er kontaktperson? Hur lång tid tar det, och vad behöver ni leverera och när? Ett tydligt upplägg gör projektet tryggare, oavsett pris.</p>
      <blockquote>Jämför vad ni får, inte bara slutsumman.</blockquote>
      <h2>Hur vi gör</h2>
      <p>Våra uppdrag skiljer sig mycket åt, så vi har ingen prislista. Vi går igenom vad ni behöver och skickar sedan en offert som beskriver vad som ingår, så att ni kan jämföra på riktigt. Ni binder er inte till något genom att fråga. Läs mer om hur ett <a href="/om-oss">samarbete med oss</a> går till, eller <a href="/starta-ett-projekt">berätta om ert projekt</a>.</p>
    `,
  },
];
