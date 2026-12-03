import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

// Delningsbild för hela sajten (sidor utan egen bild ärver den). Samma
// formspråk som sajten: mörkgrönt, Poppins, lila accent och Ada & Malin.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Lindqvist / Holmgren – hemsidor och system i Karlstad";

// Fasta sökvägar (inte variabler) så att bara de här filerna följer med i
// serverfunktionen, inte hela projektet.
const png = (buf: Buffer) => `data:image/png;base64,${buf.toString("base64")}`;

export default async function Image() {
  const [poppins600, poppins700, logoBuf, adaBuf, malinBuf] = await Promise.all([
    readFile(path.join(process.cwd(), "lib/pdf/fonts/Poppins-600.ttf")),
    readFile(path.join(process.cwd(), "lib/pdf/fonts/Poppins-700.ttf")),
    readFile(path.join(process.cwd(), "public/images/email/logo-on-dark.png")),
    readFile(path.join(process.cwd(), "public/images/email/ada.png")),
    readFile(path.join(process.cwd(), "public/images/email/malin.png")),
  ]);
  const [logo, ada, malin] = [png(logoBuf), png(adaBuf), png(malinBuf)];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#06301f",
          backgroundImage: "radial-gradient(circle at 88% 8%, rgba(201,178,232,0.35) 0%, transparent 42%), radial-gradient(circle at 0% 100%, rgba(47,154,108,0.35) 0%, transparent 45%)",
          fontFamily: "Poppins",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <img src={logo} height={64} alt="" />
          <div style={{ display: "flex", gap: 10 }}>
            {["Webb", "System", "Design", "SEO"].map((t) => (
              <div key={t} style={{ display: "flex", padding: "8px 18px", borderRadius: 999, backgroundColor: "rgba(255,255,255,0.1)", fontSize: 22, fontWeight: 600 }}>
                {t}
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 78, fontWeight: 700, lineHeight: 1.04, letterSpacing: -2.5 }}>
            <span>Hemsidor och system</span>
            <span>
              som ger&nbsp;<span style={{ color: "#c9b2e8" }}>fler kunder.</span>
            </span>
          </div>
          <div style={{ marginTop: 22, fontSize: 30, color: "#cfe6da", fontWeight: 600 }}>Ni pratar alltid direkt med oss. Svar inom 24 timmar.</div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ display: "flex" }}>
                  <img src={ada} width={64} height={64} alt="" style={{ borderRadius: 999, border: "4px solid #06301f" }} />
                  <img src={malin} width={64} height={64} alt="" style={{ borderRadius: 999, border: "4px solid #06301f", marginLeft: -18 }} />
            </div>
            <div style={{ fontSize: 26, fontWeight: 600 }}>Ada &amp; Malin · Karlstad</div>
          </div>
          <div style={{ display: "flex", padding: "14px 26px", borderRadius: 999, backgroundColor: "#ffffff", color: "#06301f", fontSize: 24, fontWeight: 700 }}>
            lindqvistholmgren.se
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Poppins", data: poppins600, weight: 600, style: "normal" },
        { name: "Poppins", data: poppins700, weight: 700, style: "normal" },
      ],
    },
  );
}
