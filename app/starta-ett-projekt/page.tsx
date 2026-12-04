import type { Metadata } from "next";
import { ChevronRight, Rocket } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { StartProjectButton } from "@/components/contact/StartProjectButton";
import { Process } from "@/components/sections/Process";
import { Stats } from "@/components/sections/Stats";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Starta ett projekt – få ett förslag", description: "Berätta kort vad ni behöver, en ny hemsida, logotyp, webbshop eller ett eget system, så återkommer vi inom 24 timmar med ett förslag på nästa steg.", path: "/starta-ett-projekt" });

export default function StartaEttProjektPage() {
  return (
    <>
      <PageHero
        icon={Rocket}
        eyebrow="Starta ett projekt"
        title="Redo att sätta igång?"
        description="Svara på några korta frågor om vad ni behöver hjälp med, er budget och tidsram — det tar ett par minuter, och sen hör vi av oss inom 24 timmar."
      >
        <StartProjectButton trackingLocation="starta-ett-projekt">
          Starta ett projekt
          <ChevronRight size={16} strokeWidth={2.5} />
        </StartProjectButton>
      </PageHero>
      <Process />
      <Stats />
    </>
  );
}
