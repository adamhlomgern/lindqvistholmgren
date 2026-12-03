import fs from "fs";
import path from "path";
import { Document, Font, Image, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { chapters, money, offerTotals, sectionSum, textBlocks, VAT, type Offer, type OfferSection } from "@/lib/offers/model";
import { contactInfo, paymentInfo } from "@/lib/data/site-info";

// Offerten som PDF: försättsblad, innehållsförteckning när den är lång,
// kapitel som börjar på ny sida, alla block och en sammanfattning med plats
// för underskrift (eller "godkänd digitalt"). Bilder hämtas i förväg
// (lib/pdf/images.ts) och skickas in som buffertar.

const dir = path.join(process.cwd(), "lib/pdf");
const font = (file: string) => {
  const full = path.join(dir, "fonts", file);
  return fs.existsSync(full) ? `data:font/ttf;base64,${fs.readFileSync(full).toString("base64")}` : undefined;
};
const g = { 400: font("Geist-Regular.ttf"), 500: font("Geist-Medium.ttf"), 700: font("Geist-Bold.ttf") };
const p = { 500: font("Poppins-500.ttf"), 600: font("Poppins-600.ttf"), 700: font("Poppins-700.ttf") };
if (g[400] && g[500] && g[700]) Font.register({ family: "Geist", fonts: [{ src: g[400], fontWeight: 400 }, { src: g[500], fontWeight: 500 }, { src: g[700], fontWeight: 700 }] });
if (p[500] && p[600] && p[700]) Font.register({ family: "Poppins", fonts: [{ src: p[500], fontWeight: 500 }, { src: p[600], fontWeight: 600 }, { src: p[700], fontWeight: 700 }] });
Font.registerHyphenationCallback((word) => [word]);
const body = g[400] ? "Geist" : "Helvetica";
const display = p[600] ? "Poppins" : body;
const logoPath = path.join(dir, "assets/logo-on-dark.png");
const logo = fs.existsSync(logoPath) ? fs.readFileSync(logoPath) : null;
const avatar = (name: string) => {
  const f = path.join(process.cwd(), "public/images/email", `${name.toLowerCase()}.png`);
  return fs.existsSync(f) ? fs.readFileSync(f) : null;
};

const c = {
  ink: "#121614",
  muted: "#59615c",
  subtle: "#8a918d",
  line: "#e3e7e3",
  sunken: "#f4f6f3",
  pine: "#0b5b41",
  pineDeep: "#06301f",
  pineSoft: "#e1f3e9",
  pineText: "#cfe6da",
  lilac: "#c9b2e8",
  lilacSoft: "#f6f0fc",
  plum: "#5b3a83",
};

const s = StyleSheet.create({
  page: { paddingTop: 54, paddingHorizontal: 54, paddingBottom: 64, fontFamily: body, fontSize: 10, color: c.ink, lineHeight: 1.5 },
  h1: { fontFamily: display, fontWeight: 700, fontSize: 34, lineHeight: 1.1, letterSpacing: -0.8, color: "#fff" },
  h2: { fontFamily: display, fontWeight: 600, fontSize: 16, lineHeight: 1.25, letterSpacing: -0.2 },
  muted: { color: c.muted },
  eyebrow: { fontSize: 7.5, fontWeight: 700, color: c.subtle, textTransform: "uppercase", letterSpacing: 1.2 },
  footer: { position: "absolute", bottom: 26, left: 54, right: 54, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: c.subtle },
});

const img = (buf: Buffer | undefined) => (buf ? { data: buf, format: "jpg" as const } : null);

function Paragraphs({ text, size = 10 }: { text: string; size?: number }) {
  return (
    <View>
      {textBlocks(text).map((b, i) =>
        b.kind === "p" ? (
          <Text key={i} style={{ fontSize: size, color: c.muted, marginBottom: 6 }}>
            {b.text}
          </Text>
        ) : (
          <View key={i} style={{ marginBottom: 6 }}>
            {b.items.map((item, j) => (
              <View key={j} style={{ flexDirection: "row", marginBottom: 3 }}>
                <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: c.pine, marginTop: size * 0.5, marginRight: 8 }} />
                <Text style={{ flex: 1, fontSize: size, color: c.ink }}>{item}</Text>
              </View>
            ))}
          </View>
        ),
      )}
    </View>
  );
}

function Block({ section: b, images, selected, chapterNumber, exVat }: { section: OfferSection; images: Record<string, Buffer>; selected: string[]; chapterNumber?: string; exVat: boolean }) {
  const title = (t: string) => (t ? <Text style={[s.h2, { marginBottom: 8 }]}>{t}</Text> : null);
  switch (b.type) {
    case "sidbrytning":
      return <View break />;
    case "kapitel":
      return (
        <View break minPresenceAhead={120} style={{ marginBottom: 18 }}>
          <Text style={{ fontFamily: display, fontWeight: 700, fontSize: 40, color: c.lilac, lineHeight: 1 }}>{chapterNumber}</Text>
          <Text style={{ fontFamily: display, fontWeight: 700, fontSize: 26, letterSpacing: -0.6, marginTop: 6, lineHeight: 1.2 }}>{b.title}</Text>
          {b.lead ? <Text style={{ fontSize: 12, color: c.muted, marginTop: 6 }}>{b.lead}</Text> : null}
          <View style={{ height: 3, width: 40, backgroundColor: c.pine, marginTop: 14, borderRadius: 2 }} />
        </View>
      );
    case "text":
    case "villkor":
      return (
        <View style={{ marginBottom: 18 }} wrap>
          <View minPresenceAhead={60}>{title(b.title)}</View>
          <Paragraphs text={b.body} size={b.type === "villkor" ? 9 : 10.5} />
        </View>
      );
    case "nasta-steg":
      return (
        <View style={{ marginBottom: 18, backgroundColor: c.pineSoft, borderRadius: 14, padding: 18 }} wrap={false}>
          {title(b.title)}
          {textBlocks(b.body).flatMap((x) => (x.kind === "ul" ? x.items : [x.text])).map((item, i) => (
            <View key={i} style={{ flexDirection: "row", marginTop: 6 }}>
              <Text style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c.pine, color: "#fff", fontSize: 9, fontWeight: 700, textAlign: "center", paddingTop: 5, marginRight: 10 }}>{i + 1}</Text>
              <Text style={{ flex: 1, fontSize: 10.5, paddingTop: 3 }}>{item}</Text>
            </View>
          ))}
        </View>
      );
    case "om-oss": {
      const ada = avatar("ada");
      const malin = avatar("malin");
      return (
        <View style={{ marginBottom: 18, backgroundColor: c.lilacSoft, borderRadius: 14, padding: 18, flexDirection: "row" }} wrap={false}>
          <View style={{ flexDirection: "row", marginRight: 16 }}>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf */}
            {ada && <Image src={{ data: ada, format: "png" }} style={{ width: 44, height: 44, borderRadius: 22 }} />}
            {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf */}
            {malin && <Image src={{ data: malin, format: "png" }} style={{ width: 44, height: 44, borderRadius: 22, marginLeft: -10 }} />}
          </View>
          <View style={{ flex: 1 }}>
            {title(b.title)}
            <Paragraphs text={b.body} />
          </View>
        </View>
      );
    }
    case "tidsplan":
      return (
        <View style={{ marginBottom: 18 }} wrap={b.steps.length > 6}>
          <View minPresenceAhead={80}>{title(b.title)}</View>
          {b.steps.map((step, i) => (
            <View key={step.id} style={{ flexDirection: "row", marginBottom: 10 }} wrap={false}>
              <View style={{ width: 24, alignItems: "center", marginRight: 12 }}>
                <Text style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.pineSoft, color: c.pine, fontFamily: display, fontWeight: 600, fontSize: 10, textAlign: "center", paddingTop: 5 }}>{i + 1}</Text>
              </View>
              <View style={{ flex: 1, paddingTop: 3 }}>
                <Text style={{ fontWeight: 700, fontSize: 10.5 }}>
                  {step.title}
                  {step.when ? <Text style={{ fontWeight: 400, color: c.subtle }}>{`   ${step.when}`}</Text> : null}
                </Text>
                {step.text ? <Text style={{ color: c.muted, marginTop: 2 }}>{step.text}</Text> : null}
              </View>
            </View>
          ))}
        </View>
      );
    case "priser":
      return (
        <View style={{ marginBottom: 18 }} wrap={false}>
          {title(b.title)}
          <View style={{ borderWidth: 1, borderColor: c.line, borderRadius: 10 }}>
            {b.rows.map((r) => (
              <View key={r.id} style={{ flexDirection: "row", paddingVertical: 8, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: c.line }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: 500 }}>{r.name}</Text>
                  {r.detail ? <Text style={{ fontSize: 8.5, color: c.muted }}>{r.detail}</Text> : null}
                </View>
                {Number(r.qty) !== 1 && <Text style={{ fontSize: 8.5, color: c.muted, marginRight: 12, paddingTop: 1 }}>{`${r.qty} ${r.unit} × ${money(r.price)}`}</Text>}
                <Text style={{ fontWeight: 500 }}>
                  {money((Number(r.qty) || 0) * (Number(r.price) || 0))}
                  {b.recurring === "manad" ? "/mån" : ""}
                </Text>
              </View>
            ))}
            <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 9, paddingHorizontal: 12, backgroundColor: c.sunken, borderBottomLeftRadius: 10, borderBottomRightRadius: 10 }}>
              <Text style={{ fontWeight: 700 }}>Summa{exVat ? " ex. moms" : ""}</Text>
              <Text style={{ fontFamily: display, fontWeight: 600, fontSize: 12 }}>
                {money(sectionSum(b))}
                {b.recurring === "manad" ? "/mån" : ""}
              </Text>
            </View>
          </View>
          {b.note ? <Text style={{ fontSize: 8.5, color: c.muted, marginTop: 4 }}>{b.note}</Text> : null}
        </View>
      );
    case "tillval":
      return (
        <View style={{ marginBottom: 18 }} wrap={false}>
          {title(b.title)}
          {b.items.map((item) => {
            const on = selected.includes(item.id);
            return (
              <View key={item.id} style={{ flexDirection: "row", alignItems: "flex-start", padding: 10, marginBottom: 6, borderRadius: 10, borderWidth: 1, borderColor: on ? "#9fd3b8" : c.line, backgroundColor: on ? c.pineSoft : "#fff" }}>
                <View style={{ width: 11, height: 11, borderRadius: 3, borderWidth: 1, borderColor: on ? c.pine : c.subtle, backgroundColor: on ? c.pine : "#fff", marginRight: 10, marginTop: 2 }} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: 500 }}>{item.name}</Text>
                  {item.detail ? <Text style={{ fontSize: 8.5, color: c.muted }}>{item.detail}</Text> : null}
                </View>
                <Text style={{ fontWeight: 500 }}>
                  +{money(item.price)}
                  {item.recurring === "manad" ? "/mån" : ""}
                </Text>
              </View>
            );
          })}
        </View>
      );
    case "nyckeltal":
      return (
        <View style={{ marginBottom: 18 }} wrap={false}>
          {title(b.title)}
          <View style={{ flexDirection: "row", marginHorizontal: -4 }}>
            {b.items.map((it) => (
              <View key={it.id} style={{ flex: 1, margin: 4, padding: 14, backgroundColor: c.sunken, borderRadius: 12 }}>
                <Text style={{ fontFamily: display, fontWeight: 700, fontSize: 20, color: c.pine, letterSpacing: -0.4, lineHeight: 1.2 }}>{it.value}</Text>
                <Text style={{ fontSize: 8.5, color: c.muted, marginTop: 2 }}>{it.label}</Text>
              </View>
            ))}
          </View>
        </View>
      );
    case "case":
      return (
        <View style={{ marginBottom: 18 }}>
          <View minPresenceAhead={120}>{title(b.title)}</View>
          {b.cases.map((cs) => {
            const pic = img(images[cs.image]);
            return (
              <View key={cs.slug} style={{ flexDirection: "row", marginBottom: 10, borderWidth: 1, borderColor: c.line, borderRadius: 12 }} wrap={false}>
                {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf */}
                {pic && <Image src={pic} style={{ width: 170, height: 115, objectFit: "cover", borderTopLeftRadius: 12, borderBottomLeftRadius: 12 }} />}
                <View style={{ flex: 1, padding: 12 }}>
                  <Text style={s.eyebrow}>{cs.client}</Text>
                  <Text style={{ fontFamily: display, fontWeight: 600, fontSize: 12, marginTop: 2 }}>{cs.title}</Text>
                  <Text style={{ fontSize: 8.5, color: c.muted, marginTop: 4 }}>{cs.summary}</Text>
                  {cs.stats.length > 0 && (
                    <View style={{ flexDirection: "row", marginTop: 6 }}>
                      {cs.stats.slice(0, 3).map((st, i) => (
                        <Text key={i} style={{ fontSize: 8.5, marginRight: 12 }}>
                          <Text style={{ fontWeight: 700, color: c.pine }}>{st.value}</Text> {st.label}
                        </Text>
                      ))}
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      );
    case "citat": {
      const av = b.avatar ? images[b.avatar] : undefined;
      return (
        <View style={{ marginBottom: 18, paddingLeft: 16, borderLeftWidth: 3, borderLeftColor: c.lilac }} wrap={false}>
          {b.title ? <Text style={[s.eyebrow, { marginBottom: 6 }]}>{b.title}</Text> : null}
          <Text style={{ fontFamily: display, fontWeight: 500, fontSize: 14, lineHeight: 1.4 }}>{`”${b.quote}”`}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }}>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf */}
            {av && <Image src={{ data: av, format: "jpg" }} style={{ width: 24, height: 24, borderRadius: 12, marginRight: 8 }} />}
            <Text style={{ fontSize: 9 }}>
              <Text style={{ fontWeight: 700 }}>{b.name}</Text>
              {b.role ? `, ${b.role}` : ""}
            </Text>
          </View>
        </View>
      );
    }
    case "bild": {
      const pic = img(images[b.url]);
      if (!pic) return null;
      return (
        <View style={{ marginBottom: 18, alignItems: b.size === "medel" ? "center" : "stretch" }} wrap={false}>
          {b.title ? <Text style={[s.h2, { marginBottom: 8 }]}>{b.title}</Text> : null}
          {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf */}
          <Image src={pic} style={{ width: b.size === "medel" ? "65%" : "100%", borderRadius: 10 }} />
          {b.caption ? <Text style={{ fontSize: 8.5, color: c.muted, marginTop: 4 }}>{b.caption}</Text> : null}
        </View>
      );
    }
  }
}

export function OfferDocument({ offer, images, selected }: { offer: Offer; images: Record<string, Buffer>; selected: string[] }) {
  const { oneTime, monthly } = offerTotals(offer.sections, selected);
  const chaps = chapters(offer.sections);
  const chapterNo = new Map(chaps.map((ch) => [ch.id, ch.number]));
  const date = new Date(offer.sentAt ?? offer.createdAt).toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric" });
  const cover = img(offer.coverImage ? images[offer.coverImage] : undefined);
  const contact = offer.contactPerson?.split(" ")[0];
  const contactAv = contact ? avatar(contact) : null;
  const who = offer.customerCompany || offer.customerName;
  // Första kapitlet ska inte ge en tom sida direkt efter inledningen.
  const inlineChapterId = !offer.intro && chaps.length < 3 && offer.sections[0]?.type === "kapitel" ? offer.sections[0].id : undefined;

  return (
    <Document title={`Offert ${offer.number} – ${offer.title}`} author="Lindqvist / Holmgren" subject={offer.title} creator="lindqvistholmgren.se">
      {/* Försättsblad */}
      <Page size="A4" style={{ fontFamily: body, backgroundColor: c.pineDeep, color: "#fff" }}>
        <View style={{ padding: 54, flex: 1, justifyContent: "space-between" }}>
          <View>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf */}
            {logo ? <Image src={{ data: logo, format: "png" }} style={{ height: 30, width: 86 }} /> : <Text>Lindqvist / Holmgren</Text>}
            {/* Försättsbilden i en ram, så att den syns ordentligt och texten förblir läsbar. */}
            {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf */}
            {cover && <Image src={cover} style={{ marginTop: 34, height: 270, objectFit: "cover", borderRadius: 16 }} />}
          </View>
          <View>
            <Text style={{ fontSize: 9, color: c.pineText, letterSpacing: 1.2, textTransform: "uppercase" }}>Offert {offer.number}</Text>
            <Text style={[s.h1, { marginTop: 10, maxWidth: 440 }]}>{offer.title}</Text>
            {who ? <Text style={{ fontSize: 13, color: c.pineText, marginTop: 14, lineHeight: 1.2 }}>Till {who}{offer.customerCompany && offer.customerName ? `, ${offer.customerName}` : ""}</Text> : null}
          </View>
          <View>
            {(oneTime > 0 || monthly > 0) && (
              <View style={{ backgroundColor: "#ffffff14", borderRadius: 14, padding: 16, marginBottom: 22, flexDirection: "row" }}>
                {oneTime > 0 && (
                  <View style={{ marginRight: 30 }}>
                    <Text style={{ fontSize: 8, color: c.pineText }}>Engångskostnad{offer.pricesExVat ? " ex. moms" : ""}</Text>
                    <Text style={{ fontFamily: display, fontWeight: 600, fontSize: 18, lineHeight: 1.2 }}>{money(oneTime)}</Text>
                  </View>
                )}
                {monthly > 0 && (
                  <View>
                    <Text style={{ fontSize: 8, color: c.pineText }}>Per månad{offer.pricesExVat ? " ex. moms" : ""}</Text>
                    <Text style={{ fontFamily: display, fontWeight: 600, fontSize: 18, lineHeight: 1.2 }}>{money(monthly)}</Text>
                  </View>
                )}
              </View>
            )}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", borderTopWidth: 1, borderTopColor: "#ffffff33", paddingTop: 16 }}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf */}
                {contactAv && <Image src={{ data: contactAv, format: "png" }} style={{ width: 34, height: 34, borderRadius: 17, marginRight: 10 }} />}
                <View>
                  <Text style={{ fontSize: 8, color: c.pineText }}>Er kontakt</Text>
                  <Text style={{ fontSize: 10.5, fontWeight: 700 }}>{offer.contactPerson ?? "Ada & Malin"}</Text>
                  <Text style={{ fontSize: 8.5, color: c.pineText }}>
                    {contactInfo.phone} · {contactInfo.email}
                  </Text>
                </View>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={{ fontSize: 8.5, color: c.pineText }}>{date}</Text>
                {offer.validUntil ? <Text style={{ fontSize: 8.5, color: c.pineText }}>Giltig till {new Date(offer.validUntil).toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric" })}</Text> : null}
              </View>
            </View>
          </View>
        </View>
      </Page>

      {/* Innehåll */}
      <Page size="A4" style={s.page}>
        {offer.intro ? (
          <View style={{ marginBottom: 22 }}>
            <Paragraphs text={offer.intro} size={12} />
          </View>
        ) : null}
        {chaps.length >= 3 && (
          <View style={{ marginBottom: 24, backgroundColor: c.sunken, borderRadius: 14, padding: 18 }} wrap={false}>
            <Text style={[s.eyebrow, { marginBottom: 8 }]}>Innehåll</Text>
            {chaps.map((ch) => (
              <View key={ch.id} style={{ flexDirection: "row", paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: c.line }}>
                <Text style={{ width: 28, fontFamily: display, fontWeight: 600, color: c.plum }}>{ch.number}</Text>
                <Text style={{ flex: 1 }}>{ch.title}</Text>
              </View>
            ))}
            <View style={{ flexDirection: "row", paddingVertical: 4 }}>
              <Text style={{ width: 28, fontFamily: display, fontWeight: 600, color: c.plum }}>{String(chaps.length + 1).padStart(2, "0")}</Text>
              <Text style={{ flex: 1 }}>Sammanfattning</Text>
            </View>
          </View>
        )}

        {offer.sections.map((section) => {
          // Ett kapitel allra först på en tom sida ska inte ge en blank sida.
          if (section.type === "kapitel" && section.id === inlineChapterId) {
            const { id, ...rest } = section;
            return (
              <View key={id} style={{ marginBottom: 18 }}>
                <Text style={{ fontFamily: display, fontWeight: 700, fontSize: 40, color: c.lilac, lineHeight: 1 }}>{chapterNo.get(id)}</Text>
                <Text style={{ fontFamily: display, fontWeight: 700, fontSize: 26, marginTop: 6, lineHeight: 1.2 }}>{rest.title}</Text>
                {rest.lead ? <Text style={{ fontSize: 12, color: c.muted, marginTop: 6 }}>{rest.lead}</Text> : null}
              </View>
            );
          }
          return <Block key={section.id} section={section} images={images} selected={selected} chapterNumber={chapterNo.get(section.id)} exVat={offer.pricesExVat} />;
        })}

        {/* Sammanfattning */}
        <View style={{ marginTop: 10 }} wrap={false}>
          <Text style={[s.h2, { marginBottom: 8 }]}>Sammanfattning</Text>
          <View style={{ borderRadius: 14, backgroundColor: c.pineDeep, padding: 18, color: "#fff" }}>
            {oneTime > 0 && (
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
                <Text>Engångskostnad{offer.pricesExVat ? " ex. moms" : ""}</Text>
                <Text style={{ fontFamily: display, fontWeight: 600, fontSize: 14, lineHeight: 1.2 }}>{money(oneTime)}</Text>
              </View>
            )}
            {monthly > 0 && (
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
                <Text>Per månad{offer.pricesExVat ? " ex. moms" : ""}</Text>
                <Text style={{ fontFamily: display, fontWeight: 600, fontSize: 14, lineHeight: 1.2 }}>{money(monthly)}</Text>
              </View>
            )}
            {offer.pricesExVat && (oneTime > 0 || monthly > 0) && (
              <Text style={{ fontSize: 8.5, color: c.pineText, borderTopWidth: 1, borderTopColor: "#ffffff33", paddingTop: 6 }}>
                Moms 25 % tillkommer. Inkl. moms: {oneTime > 0 ? money(oneTime * (1 + VAT)) : ""}
                {oneTime > 0 && monthly > 0 ? " + " : ""}
                {monthly > 0 ? `${money(monthly * (1 + VAT))}/mån` : ""}
              </Text>
            )}
          </View>

          {offer.status === "godkand" ? (
            <View style={{ marginTop: 14, padding: 14, borderRadius: 12, backgroundColor: c.pineSoft }}>
              <Text style={{ fontWeight: 700, color: c.pine }}>
                Godkänd digitalt av {offer.acceptedBy}
                {offer.acceptedAt ? ` ${new Date(offer.acceptedAt).toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric" })}` : ""}.
              </Text>
            </View>
          ) : (
            <View style={{ marginTop: 18 }}>
              <Text style={{ fontSize: 9, color: c.muted, marginBottom: 14 }}>
                Godkänn enklast via länken i mejlet, eller skriv under och skicka tillbaka till {contactInfo.email}.
              </Text>
              <View style={{ flexDirection: "row" }}>
                {["Ort och datum", "Underskrift", "Namnförtydligande"].map((l, i) => (
                  <View key={l} style={{ flex: 1, marginLeft: i ? 14 : 0 }}>
                    <View style={{ borderBottomWidth: 1, borderBottomColor: c.ink, height: 26 }} />
                    <Text style={{ fontSize: 8, color: c.subtle, marginTop: 3 }}>{l}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
          <Link src={`https://lindqvistholmgren.se/offert/${offer.token}`} style={{ fontSize: 8.5, color: c.plum, marginTop: 14, textDecoration: "none" }}>
            Se offerten online: lindqvistholmgren.se/offert/{offer.token}
          </Link>
        </View>

        <View style={s.footer} fixed>
          <Text>
            Offert {offer.number} · Lindqvist / Holmgren · Bankgiro {paymentInfo.bankgiro}
          </Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
