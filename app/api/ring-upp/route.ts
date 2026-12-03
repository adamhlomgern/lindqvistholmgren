import { NextRequest, NextResponse, after } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { isRateLimited } from "@/lib/rate-limit";
import { cleanPage } from "@/lib/inquiries/sources";
import { sendInquiryMails } from "@/lib/inquiries/notify";

const DAYS = ["Idag", "I morgon", "Den här veckan"] as const;
const TIMES = ["Förmiddag", "Eftermiddag", "Spelar ingen roll"] as const;

// POST { name, phone, email?, day, time, note?, page, website } — "Bli
// uppringd". Sparas som en vanlig förfrågan (källa ring-upp) och vi får en
// notis direkt.
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (isRateLimited(`ring-upp:${ip}`)) return NextResponse.json({ error: "För många förfrågningar, försök igen senare." }, { status: 429 });

  let b: Record<string, unknown>;
  try {
    b = await request.json();
  } catch {
    return NextResponse.json({ error: "Ogiltig förfrågan." }, { status: 400 });
  }
  if (typeof b.website === "string" && b.website.trim()) return NextResponse.json({ ok: true });

  const name = typeof b.name === "string" ? b.name.trim().slice(0, 80) : "";
  const phone = typeof b.phone === "string" ? b.phone.trim().slice(0, 30) : "";
  const email = typeof b.email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim()) ? b.email.trim() : "";
  const note = typeof b.note === "string" ? b.note.trim().slice(0, 500) : "";
  const day = DAYS.find((d) => d === b.day) ?? "Den här veckan";
  const time = TIMES.find((t) => t === b.time) ?? "Spelar ingen roll";
  if (!name || phone.replace(/\D/g, "").length < 7) {
    return NextResponse.json({ error: "Fyll i namn och ett telefonnummer." }, { status: 400 });
  }

  const description = `Vill bli uppringd: ${day.toLowerCase()}, ${time.toLowerCase()}.\nTelefon: ${phone}${note ? `\n\n${note}` : ""}`;
  const row = { categories: ["vet-inte"], budget: "vet-inte", timeline: "utforskar", description, name, company: "", email, phone };
  const page = cleanPage(b.page);

  const supabase = createServiceRoleClient();
  let { error } = await supabase.from("projektforfragningar").insert({ ...row, source: "ring-upp", page });
  if (error && (error.code === "PGRST204" || error.code === "42703")) ({ error } = await supabase.from("projektforfragningar").insert(row));
  if (error) {
    console.error("[ring-upp] Kunde inte spara", error);
    return NextResponse.json({ error: "Kunde inte spara. Ring oss gärna direkt." }, { status: 500 });
  }

  after(() =>
    sendInquiryMails(
      { name, email: email || undefined, phone, description, categories: ["vet-inte"], source: "ring-upp", page },
      { urgent: true, confirm: Boolean(email) },
    ),
  );
  return NextResponse.json({ ok: true });
}
