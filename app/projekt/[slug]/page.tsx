import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowUpRight, Building2, Calendar, ChevronRight, Globe, Images, Lightbulb, Sparkles, Target, User } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { GlassCard } from "@/components/ui/GlassCard";
import { AccentBadge } from "@/components/ui/AccentBadge";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Tag } from "@/components/ui/Tag";
import { Button } from "@/components/ui/Button";
import { getProjectBySlug } from "@/lib/data/projects";
import { accentForKey, iconTextClasses } from "@/lib/design/accents";
import { CtaBanner } from "@/components/sections/CtaBanner";
import { ProjectHeroImage } from "@/components/projects/ProjectHeroImage";
import { ProjectGallery } from "@/components/projects/ProjectGallery";
import { RelatedProjects } from "@/components/projects/RelatedProjects";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { services } from "@/lib/data/services";
import { industries } from "@/lib/data/industries";
import { serviceCaseMatch } from "@/components/sections/CaseSpotlight";

const SITE_URL = "https://lindqvistholmgren.se";

export const revalidate = 3600;

type Props = {
  params: Promise<{ slug: string }>;
};

const metaFields = [
  { key: "client", label: "Kund", icon: User },
  { key: "industry", label: "Bransch", icon: Building2 },
  { key: "services", label: "Tjänster", icon: Sparkles },
  { key: "launch", label: "Lansering", icon: Calendar },
  { key: "platform", label: "Plattform", icon: Globe },
] as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) {
    return {};
  }

  // "Kundcase" i titeln och kund/bransch i beskrivningen hjälper både
  // Google och den som scrollar sökresultaten.
  const who = [project.client, project.industry].filter(Boolean).join(", ");
  const description = project.summary.length >= 110 || !who ? project.summary : `${project.summary} Kundcase: ${who}.`;
  const meta = pageMetadata({ title: `${project.title} – kundcase`, description, path: `/projekt/${project.slug}`, type: "article" });
  return project.image ? { ...meta, openGraph: { ...meta.openGraph, images: [{ url: project.image }] } } : meta;
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  const accent = accentForKey(project.category);
  const projectText = `${project.category} ${project.services ?? ""}`;
  const relatedServices = services.filter((service) => serviceCaseMatch[service.slug]?.test(projectText)).slice(0, 3);
  const relatedIndustry = industries.find((industry) => industry.caseMatch.test(`${project.slug} ${project.client} ${project.industry} ${project.title}`));
  const categoryTags = project.category
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

  const breadcrumbs = [
    { label: "Hem", href: "/" },
    { label: "Projekt", href: "/projekt" },
    { label: project.title },
  ];

  const pageUrl = `${SITE_URL}/projekt/${project.slug}`;
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.label,
      item: crumb.href ? `${SITE_URL}${crumb.href}` : pageUrl,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <Section tone="forest" className="pt-20 md:pt-28">
        <Container>
          <Breadcrumbs items={breadcrumbs} />
          <div className="mt-6 grid gap-10 md:grid-cols-2 md:items-center">
            <div>
              <div className="flex flex-wrap gap-2">
                {categoryTags.map((tag) => (
                  <Tag key={tag}>{tag}</Tag>
                ))}
              </div>
              <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.05] tracking-[-0.025em] text-fg md:text-5xl">
                {project.title}
              </h1>
              <p className="mt-6 text-lg leading-relaxed text-fg-muted">{project.intro}</p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Button href="/kontakt">
                  Starta ett liknande projekt
                  <ChevronRight size={16} strokeWidth={2.5} />
                </Button>
                <Button href="/projekt" variant="ghost">
                  Alla projekt
                </Button>
              </div>
            </div>
            <ProjectHeroImage src={project.image} alt={project.title} />
          </div>
        </Container>
      </Section>
      <Section tone="olive">
        <Container>
          <GlassCard accent={accent}>
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-5">
              {metaFields.map(({ key, label, icon }) => (
                <div key={key} className="flex flex-col gap-3">
                  <AccentBadge icon={icon} accent={accent} size={16} />
                  <div>
                    <p className="text-xs uppercase tracking-label text-fg-subtle">{label}</p>
                    <p className="mt-1.5 text-sm font-medium text-fg">{project[key]}</p>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <GlassCard accent={accent}>
              <AccentBadge icon={Target} accent={accent} />
              <h2 className="mt-4 font-display text-lg font-semibold text-fg">Utmaningen</h2>
              <p className="mt-3 text-sm leading-relaxed text-fg-muted">{project.challenge}</p>
            </GlassCard>
            <GlassCard accent={accent}>
              <AccentBadge icon={Lightbulb} accent={accent} />
              <h2 className="mt-4 font-display text-lg font-semibold text-fg">Vår lösning</h2>
              {project.solution.map((paragraph) => (
                <p key={paragraph} className="mt-3 text-sm leading-relaxed text-fg-muted first:mt-0">
                  {paragraph}
                </p>
              ))}
            </GlassCard>
          </div>

          {project.stats && project.stats.length > 0 && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {project.stats.map((stat) => (
                <GlassCard key={stat.label} accent={accent} className="text-center">
                  <p className={`font-display text-3xl font-semibold ${iconTextClasses[accent]}`}>{stat.value}</p>
                  <p className="mt-2 text-sm leading-snug text-fg-muted">{stat.label}</p>
                </GlassCard>
              ))}
            </div>
          )}

          {project.gallery && project.gallery.length > 0 && (
            <div className="mt-14">
              <div className="flex items-center gap-3">
                <AccentBadge icon={Images} accent={accent} size={16} />
                <div>
                  <h2 className="font-display text-lg font-semibold text-fg">Från projektet</h2>
                  <p className="text-sm text-fg-subtle">Klicka på en bild för att förstora.</p>
                </div>
              </div>
              <div className="mt-6">
                <ProjectGallery images={project.gallery} alt={project.title} />
              </div>
            </div>
          )}

          {(relatedServices.length > 0 || relatedIndustry) && (
            <div className="mt-14 rounded-3xl bg-surface-sunken p-6 ring-1 ring-line sm:p-8">
              <p className="font-display text-lg font-semibold text-fg">Läs mer om det vi gjorde här</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {relatedServices.map((service) => (
                  <Link key={service.slug} href={`/tjanster/${service.slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-sm font-medium text-fg ring-1 ring-line hover:ring-line-strong">
                    {service.title}
                    <ArrowUpRight size={14} />
                  </Link>
                ))}
                {relatedIndustry && (
                  <Link href={`/branscher/${relatedIndustry.slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-sm font-medium text-fg ring-1 ring-line hover:ring-line-strong">
                    Hemsidor för {relatedIndustry.lower}
                    <ArrowUpRight size={14} />
                  </Link>
                )}
              </div>
            </div>
          )}

          <div className="mt-14 flex flex-col items-start gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-fg-muted">Har ni ett liknande projekt på gång?</p>
            <div className="flex gap-3">
              <Button href="/kontakt">
                Kontakta oss
                <ChevronRight size={16} strokeWidth={2.5} />
              </Button>
              <Button href="/projekt" variant="secondary">
                Fler projekt
              </Button>
            </div>
          </div>

          <RelatedProjects currentSlug={project.slug} category={project.category} />
        </Container>
      </Section>
      <CtaBanner />
    </>
  );
}
