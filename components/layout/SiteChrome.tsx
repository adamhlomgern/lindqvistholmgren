"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileCtaBar } from "@/components/layout/MobileCtaBar";

export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");
  const isKund = pathname?.startsWith("/kund");
  const isProductDemo = pathname?.startsWith("/demo/");
  const isDesignSystem = pathname?.startsWith("/designsystem");
  // Offerter är egna dokument med eget sidhuvud (och ska kunna skrivas ut).
  const isOffer = pathname?.startsWith("/offert/");

  if (isAdmin || isKund || isProductDemo || isDesignSystem || isOffer) {
    return <>{children}</>;
  }

  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <MobileCtaBar />
    </>
  );
}
