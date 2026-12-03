import { notFound } from "next/navigation";
import { getArticleBySlug, getArticles } from "@/lib/data/articles";
import { getCategories } from "@/lib/data/categories";
import { courseOutline } from "@/lib/articles/course";
import { ArticleForm } from "@/components/admin/ArticleForm";
import { BackLink } from "@/components/admin/BackLink";

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function EditArticlePage({ params }: Props) {
  const { slug } = await params;
  const [article, articles, categories] = await Promise.all([
    getArticleBySlug(slug),
    getArticles(),
    getCategories(),
  ]);

  if (!article) {
    notFound();
  }

  const availableTags = Array.from(new Set(articles.flatMap((item) => item.tags))).sort();
  const modules = courseOutline(articles, categories);

  return (
    <div>
      <div className="hidden md:block">
        <BackLink href="/admin/artiklar" label="Kunskapsbanken" />
      </div>
      <ArticleForm article={article} availableTags={availableTags} categories={categories} modules={modules} />
    </div>
  );
}
