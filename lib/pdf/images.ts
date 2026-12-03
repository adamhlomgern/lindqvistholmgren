import fs from "node:fs/promises";
import path from "node:path";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

// Hämtar bilder till PDF:er (react-pdf klarar bara JPG/PNG) och gör om dem
// till JPEG i rimlig storlek. Lokala sökvägar (/images/…) läses från public/.
// Externa adresser hämtas bara om de pekar mot publika servrar, med
// tidsgräns och storleksgräns. Går något fel blir det ingen bild, inget fel.

const MAX_BYTES = 6 * 1024 * 1024;

function privateIp(ip: string) {
  if (isIP(ip) === 6) return ip === "::1" || /^f[cd]|^fe80/i.test(ip);
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

async function fetchRemote(url: URL): Promise<Buffer | null> {
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  try {
    const addrs = isIP(url.hostname) ? [{ address: url.hostname }] : await lookup(url.hostname, { all: true });
    if (!addrs.length || addrs.some((a) => privateIp(a.address))) return null;
    const res = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.byteLength > MAX_BYTES ? null : buf;
  } catch {
    return null;
  }
}

async function readLocal(src: string): Promise<Buffer | null> {
  const clean = path.posix.normalize(src.split("?")[0]);
  if (!clean.startsWith("/images/")) return null;
  try {
    return await fs.readFile(path.join(process.cwd(), "public", clean));
  } catch {
    return null;
  }
}

export async function loadPdfImage(src: string | null | undefined, maxWidth = 1400): Promise<Buffer | null> {
  if (!src) return null;
  let raw: Buffer | null = null;
  if (src.startsWith("/")) {
    // Sajtens egna bilder: från disk om de finns i serverfunktionen, annars
    // via sajtens adress.
    raw = (await readLocal(src)) ?? (src.startsWith("/images/") ? await fetchRemote(new URL(src, "https://lindqvistholmgren.se")) : null);
  } else {
    try {
      raw = await fetchRemote(new URL(src));
    } catch {
      raw = null;
    }
  }
  if (!raw) return null;
  try {
    const sharp = (await import("sharp")).default;
    return await sharp(raw).rotate().resize({ width: maxWidth, withoutEnlargement: true }).flatten({ background: "#ffffff" }).jpeg({ quality: 82 }).toBuffer();
  } catch {
    // Utan sharp: bara JPG/PNG går att använda som de är.
    const isJpg = raw[0] === 0xff && raw[1] === 0xd8;
    const isPng = raw[0] === 0x89 && raw[1] === 0x50;
    return isJpg || isPng ? raw : null;
  }
}
