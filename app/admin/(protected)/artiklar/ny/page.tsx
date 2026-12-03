import { ArticleForm } from "@/components/admin/ArticleForm";
import { BackLink } from "@/components/admin/BackLink";
import { getArticles } from "@/lib/data/articles";
import { getCategories } from "@/lib/data/categories";
import { courseOutline } from "@/lib/articles/course";

type Props = { searchParams: Promise<{ modul?: string }> };

export default async function NewArticlePage({ searchParams }: Props) {
  const { modul } = await searchParams;
  const [articles, categories] = await Promise.all([getArticles(), getCategories()]);
  const modules = courseOutline(articles, categories);
  const initialCategory = categories.some((c) => c.name === modul) ? modul : undefined;
  const availableTags = Array.from(new Set(articles.flatMap((article) => article.tags))).sort();

  return (
    <div>
      <div className="hidden md:block">
        <BackLink href="/admin/artiklar" label="Kunskapsbanken" />
      </div>
      <ArticleForm availableTags={availableTags} categories={categories} modules={modules} initialCategory={initialCategory} />
    </div>
  );
}
