import Link from "next/link";
import { FileText, GraduationCap, LayoutGrid, Plus } from "lucide-react";
import { AdminArticlesGrid } from "@/components/admin/AdminArticlesGrid";
import { CourseManager } from "@/components/admin/CourseManager";
import { getArticles } from "@/lib/data/articles";
import { getCategories } from "@/lib/data/categories";
import { articleDrafts } from "@/lib/data/article-drafts";
import { importArticleDrafts } from "@/lib/actions/articles";

type Props = { searchParams: Promise<{ vy?: string }> };

// Kunskapsbanken i admin. Standard är kursvyn (samma upplägg som besökaren
// ser på /artiklar: moduler och numrerade lektioner); "Alla artiklar" är den
// gamla rutnätsvyn med filter och sortering.
export default async function AdminArticlesPage({ searchParams }: Props) {
  const { vy } = await searchParams;
  const view = vy === "alla" ? "alla" : "kurs";
  const [articles, categories] = await Promise.all([getArticles(), getCategories()]);
  const missingDrafts = articleDrafts.filter((draft) => !articles.some((article) => article.slug === draft.slug));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-fg">Kunskapsbanken</h1>
          <p className="mt-1 text-sm text-fg-muted">Artiklarna är lektioner, kategorierna är moduler. Precis som besökaren ser dem.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        {view === "alla" && (
          <Link href="/admin/artiklar/ny" className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover">
            <Plus size={15} strokeWidth={2.5} />
            Ny lektion
          </Link>
        )}
        <div className="inline-flex rounded-full bg-surface p-1 ring-1 ring-line">
          {(
            [
              ["kurs", GraduationCap, "Kursvy", "/admin/artiklar"],
              ["alla", LayoutGrid, "Alla artiklar", "/admin/artiklar?vy=alla"],
            ] as const
          ).map(([id, Icon, label, href]) => (
            <Link
              key={id}
              href={href}
              aria-current={view === id ? "page" : undefined}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${view === id ? "bg-fg text-canvas" : "text-fg-muted hover:text-fg"}`}
            >
              <Icon size={15} />
              {label}
            </Link>
          ))}
        </div>
        </div>
      </div>

      {missingDrafts.length > 0 && (
        <form action={importArticleDrafts} className="mt-6 flex flex-col gap-4 rounded-2xl bg-surface p-5 ring-1 ring-line sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pine-50 text-pine-700 ring-1 ring-pine-100">
              <FileText size={17} />
            </span>
            <div>
              <p className="font-semibold text-fg">{missingDrafts.length === 1 ? "1 färdigt artikelutkast" : `${missingDrafts.length} färdiga artikelutkast`} att importera</p>
              <p className="mt-0.5 text-sm text-fg-muted">{missingDrafts.map((draft) => draft.title).join(" · ")}</p>
              <p className="mt-1 text-sm text-fg-muted">De läggs in som utkast. Läs igenom, justera kategori och publicera de ni vill ha.</p>
            </div>
          </div>
          <button type="submit" className="shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover">
            Importera utkast
          </button>
        </form>
      )}

      <div className="mt-6">
        {view === "kurs" ? (
          // key: ny/ändrad modul ger nytt startläge (komponenten håller egen ordning).
          <CourseManager key={categories.map((c) => `${c.name}:${c.lessonOrder?.join(",") ?? ""}`).join("|") + articles.length} categories={categories} articles={articles} />
        ) : (
          <AdminArticlesGrid articles={articles} categories={categories} />
        )}
      </div>
    </div>
  );
}
