import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { servicePages } from "@/lib/data/service-pages";

// Fördjupningssidorna under en tjänst (t.ex. Logotyp, Grafisk profil under
// Design). Hjälper besökaren vidare och Google att hitta sidorna.
export function ServiceSubpages({ category, title, tone = "subtle" }: { category: string; title: string; tone?: "light" | "subtle" }) {
  const pages = servicePages.filter((p) => p.category === category);
  if (pages.length === 0) return null;
  return (
    <Section tone={tone} className="!py-16 md:!py-20">
      <Container>
        <p className="text-sm font-medium text-fg-muted">Läs mer</p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-fg md:text-3xl">{title}</h2>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pages.map((page) => (
            <li key={page.slug}>
              <Link href={`/tjanster/${page.category}/${page.slug}`} className="group flex h-full flex-col rounded-2xl bg-surface p-5 ring-1 ring-line transition-shadow hover:shadow-card hover:ring-line-strong">
                <span className="flex items-center justify-between gap-3 font-display text-lg font-semibold text-fg">
                  {page.title}
                  <ArrowUpRight size={16} className="shrink-0 text-fg-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
                <span className="mt-1.5 text-sm leading-relaxed text-fg-muted">{page.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}
