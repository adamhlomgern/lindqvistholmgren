"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Check, ChevronLeft, ChevronRight, GraduationCap, LoaderCircle, MoreHorizontal, Trash2, X } from "lucide-react";
import type { Article, ArticleStatus } from "@/lib/types";
import type { ArticleCategory } from "@/lib/data/categories";
import { articleIcons, resolveCategoryVisual } from "@/lib/articles/visuals";
import { createArticle, updateArticle, deleteArticle, type ArticleFormState } from "@/lib/actions/articles";
import { AccentBadge } from "@/components/ui/AccentBadge";
import { Select } from "@/components/ui/Select";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { TagPicker } from "@/components/admin/TagPicker";
import { ArticleOutline } from "@/components/admin/ArticleOutline";
import { AutoGrowTextarea } from "@/components/admin/AutoGrowTextarea";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Card } from "@/components/ui/Card";
import type { OutlineHeading } from "@/lib/articles/outline";
import type { CourseOutlineModule } from "@/lib/articles/course";
import { articleStatusClasses, articleStatusLabels } from "@/lib/articles/status";
import { badgeClasses } from "@/lib/articles/visuals";

const inputClasses =
  "w-full min-w-0 rounded-lg border border-line-strong bg-surface px-4 py-3 text-sm text-fg placeholder:text-fg-subtle focus:border-primary focus:ring-4 focus:ring-primary/10 focus:outline-none disabled:opacity-50";

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  // A <label> here would be nice for a11y, but native label-click-delegation
  // forwards any click inside it to the *first* labelable descendant — a
  // real problem once a field contains more than one control (toolbar
  // buttons, tag pills), where it hijacks clicks meant for something else.
  return (
    <div className="block min-w-0">
      <span className="block text-xs font-medium uppercase tracking-label text-fg-muted">{label}</span>
      {hint && <span className="mt-0.5 block text-xs text-fg-subtle">{hint}</span>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

type Tab = "innehall" | "publicering" | "seo";

const tabs: { value: Tab; label: string }[] = [
  { value: "innehall", label: "Innehåll" },
  { value: "publicering", label: "Publicering" },
  { value: "seo", label: "SEO" },
];

const statusOptions: { value: ArticleStatus; label: string }[] = [
  { value: "publicerad", label: "Publicerad" },
  { value: "utkast", label: "Utkast" },
  { value: "schemalagd", label: "Schemalagd" },
  { value: "avpublicerad", label: "Avpublicerad" },
];

type ArticleFormProps = {
  article?: Article;
  availableTags: string[];
  categories: ArticleCategory[];
  // Kursens upplägg (modul = kategori, lektioner i läsordning) så att
  // editorn kan visa var lektionen ligger, precis som besökaren ser det.
  modules?: CourseOutlineModule[];
  initialCategory?: string;
};

type SaveState = (NonNullable<ArticleFormState> & { submittedVersion: number }) | undefined;

export function ArticleForm({ article, availableTags, categories, modules = [], initialCategory }: ArticleFormProps) {
  const isEditing = Boolean(article);
  const editVersionRef = useRef(0);
  const [editVersion, setEditVersion] = useState(0);
  const [state, formAction, pending] = useActionState<SaveState, FormData>(async (previous, formData) => {
    const submittedVersion = editVersionRef.current;
    if (!article) {
      const result = await createArticle(previous, formData);
      return { ...result, submittedVersion };
    }
    try {
      const result = await updateArticle(article.slug, previous, formData);
      return { ...result, submittedVersion };
    } catch (error) {
      unstable_rethrow(error);
      return { error: "Kunde inte bekräfta sparningen. Dina ändringar finns kvar här. Försök igen.", submittedVersion };
    }
  }, undefined);

  function markChanged() {
    editVersionRef.current += 1;
    setEditVersion(editVersionRef.current);
  }

  const hasUnsavedChanges = editVersion > (state?.savedAt ? state.submittedVersion : 0);
  const saved = Boolean(state?.savedAt) && !hasUnsavedChanges;

  const [tab, setTab] = useState<Tab>("innehall");
  const [category, setCategory] = useState(article?.category ?? initialCategory ?? categories[0]?.name ?? "");
  const [status, setStatus] = useState<ArticleStatus>(article?.status ?? "publicerad");
  const [dateValue, setDateValue] = useState(article?.date ?? "");
  const [outline, setOutline] = useState<OutlineHeading[]>([]);
  const [wordCount, setWordCount] = useState(0);
  const [titleValue, setTitleValue] = useState(article?.title ?? "");
  const [excerptValue, setExcerptValue] = useState(article?.excerpt ?? "");
  const [slugValue, setSlugValue] = useState(article?.slug ?? "");
  const [seoTitleValue, setSeoTitleValue] = useState(article?.seoTitle ?? "");
  const [metaDescriptionValue, setMetaDescriptionValue] = useState(article?.metaDescription ?? "");
  const [menuOpen, setMenuOpen] = useState(false);
  const [structureOpen, setStructureOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setCompact(!entry.isIntersecting), { threshold: 0 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { icon, accent } = resolveCategoryVisual(categories, category);
  const Icon = articleIcons[icon];
  const readMinutes = Math.max(1, Math.round(wordCount / 200));

  // Var i kursen lektionen hamnar: modulnummer och lektionsnummer. En ny
  // lektion (eller en som byter modul) hamnar sist i modulen.
  const currentModule = modules.find((m) => m.name === category);
  const lessonIndex = currentModule && article ? currentModule.lessons.findIndex((l) => l.slug === article.slug) : -1;
  const lessonsInModule = currentModule
    ? lessonIndex >= 0
      ? currentModule.lessons
      : [...currentModule.lessons.filter((l) => l.slug !== article?.slug), { slug: article?.slug ?? "__ny", title: titleValue || "Den här lektionen", status }]
    : [];
  const position = lessonsInModule.findIndex((l) => l.slug === (article?.slug ?? "__ny"));
  const lessonLabel = currentModule ? `Modul ${currentModule.number} · Lektion ${currentModule.number}.${position + 1}` : null;
  const prev = position > 0 ? lessonsInModule[position - 1] : null;
  const next = position >= 0 && position < lessonsInModule.length - 1 ? lessonsInModule[position + 1] : null;
  const leave = (event: React.MouseEvent) => {
    if (hasUnsavedChanges && !confirm("Du har osparade ändringar. Lämna ändå?")) event.preventDefault();
  };

  if (categories.length === 0) {
    return (
      <p className="text-sm text-fg-muted">
        Du behöver{" "}
        <Link href="/admin/kategorier" className="text-primary hover:underline">
          lägga till en kategori
        </Link>{" "}
        innan du kan skapa en artikel.
      </p>
    );
  }

  return (
    <form
      action={formAction}
      onChange={(event) => {
        const target = event.target as unknown as { name?: string };
        if (target.name) markChanged();
      }}
      className="flex flex-col gap-6"
    >
      <div ref={sentinelRef} aria-hidden className="h-px" />

      <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line bg-canvas/90 backdrop-blur px-4 py-2 backdrop-blur sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/admin/artiklar"
            aria-label="Tillbaka till artiklar"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-fg/5 hover:text-fg md:hidden"
          >
            <ArrowLeft size={16} strokeWidth={2.25} />
          </Link>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-fg">{titleValue || "Ny lektion"}</p>
            {!compact && (
              <p className="text-xs text-fg-muted">
                {lessonLabel ? `${lessonLabel} · ` : ""}
                {wordCount > 0 ? `${wordCount} ord · cirka ${readMinutes} min läsning` : "Inget innehåll ännu"}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {isEditing && (
            <Link
              href={`/admin/artiklar/${article!.slug}/forhandsgranska`}
              target="_blank"
              aria-label="Förhandsgranska"
              title="Förhandsgranska"
              className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              <span className="hidden sm:inline">Förhandsgranska</span>
              <ArrowUpRight size={14} strokeWidth={2.5} />
            </Link>
          )}
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-colors hover:bg-primary-hover disabled:opacity-60 sm:px-5"
          >
            {pending && <LoaderCircle size={14} aria-hidden className="animate-spin motion-reduce:animate-none" />}
            {pending ? "Sparar…" : isEditing ? "Spara" : "Skapa"}
          </button>
          {isEditing && (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Fler alternativ"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="flex h-8 w-8 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-fg/5 hover:text-fg"
              >
                <MoreHorizontal size={16} strokeWidth={2.25} />
              </button>
              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-20 mt-1.5 w-52 rounded-xl border border-line bg-surface p-1.5 shadow-pop"
                >
                  <ConfirmDialog
                    trigger={
                      <button
                        type="button"
                        role="menuitem"
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-coral transition-colors hover:bg-coral/10"
                      >
                        <Trash2 size={14} strokeWidth={2.25} />
                        Radera artikel
                      </button>
                    }
                    title={`Radera artikeln "${article!.title}"?`}
                    description="Det går inte att ångra."
                    confirmLabel="Radera"
                    destructive
                    onConfirm={() => deleteArticle(article!.slug)}
                  />
                </div>
              )}
            </div>
          )}
        </div>
        <div role="status" aria-live="polite" aria-atomic="true" className={`flex w-full items-center justify-end gap-1.5 text-xs ${state?.error && !pending ? "text-coral" : saved && !pending ? "text-primary" : "text-fg-muted"}`}>
          {saved && !pending && <Check size={14} aria-hidden />}
          {pending ? "Sparar ändringarna…" : state?.error ? state.error : hasUnsavedChanges ? "Du har osparade ändringar" : saved ? "Ändringarna är sparade" : null}
        </div>
      </div>

      <div className="flex items-center gap-1 self-start rounded-full bg-fg/5 p-1">
        {tabs.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setTab(t.value)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              tab === t.value ? "bg-pine-100 text-pine-800" : "text-fg-muted hover:text-fg"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_260px] lg:items-start">
        <div className="min-w-0">
          <div
            className={
              tab === "innehall"
                ? "flex flex-col gap-5 sm:rounded-2xl sm:bg-fg/5 sm:p-6"
                : "hidden"
            }
          >
            <Field label="Titel">
              <AutoGrowTextarea
                name="title"
                value={titleValue}
                onChange={setTitleValue}
                required
                maxHeight={110}
                className={`${inputClasses} font-display font-semibold`}
              />
            </Field>
            <Field label="Ingress (visas i listan)" hint={`${excerptValue.length} tecken`}>
              <AutoGrowTextarea
                name="excerpt"
                value={excerptValue}
                onChange={setExcerptValue}
                required
                maxHeight={200}
                className={inputClasses}
              />
            </Field>
            <RichTextEditor
              name="content"
              defaultValue={article?.content ?? ""}
              onOutlineChange={setOutline}
              onWordCountChange={setWordCount}
              onContentChange={markChanged}
              onOpenStructure={() => setStructureOpen(true)}
            />
          </div>

          <Card className={tab === "publicering" ? "flex flex-col gap-5" : "hidden"}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Status">
                <Select
                  name="status"
                  value={status}
                  onValueChange={(value) => { setStatus(value as ArticleStatus); markChanged(); }}
                  className="w-full rounded-lg px-4 py-3 text-sm"
                  options={statusOptions}
                />
              </Field>
              <Field label={status === "schemalagd" ? "Schemalagd till" : "Publiceringsdatum"}>
                <input
                  name="date"
                  type="date"
                  value={dateValue}
                  onChange={(event) => setDateValue(event.target.value)}
                  required
                  className={`${inputClasses} min-w-[9.5rem]`}
                />
              </Field>
            </div>

            <Field label="Modul i Kunskapsbanken">
              <div className="flex min-w-0 items-center gap-2">
                <AccentBadge icon={Icon} accent={accent} boxSize="compact" />
                <Select
                  name="category"
                  value={category}
                  onValueChange={(value) => { setCategory(value); markChanged(); }}
                  className="w-full min-w-0 rounded-lg px-4 py-3 text-sm"
                  options={categories.map((value, i) => ({ value: value.name, label: `Modul ${i + 1} · ${value.name}` }))}
                />
              </div>
            </Field>
            <input type="hidden" name="icon" value={icon} />

            <Field label="Taggar">
              <TagPicker name="tags" availableTags={availableTags} defaultValue={article?.tags ?? []} onChange={markChanged} />
            </Field>
          </Card>

          <Card className={tab === "seo" ? "flex flex-col gap-5" : "hidden"}>
            <div className="min-w-0">
              <span className="block text-xs font-medium uppercase tracking-label text-fg-muted">Sökmotorvisning</span>
              <div className="mt-2 min-w-0 rounded-lg border border-line bg-fg/5 px-4 py-3">
                <p className="truncate text-sm text-sky">{seoTitleValue || titleValue || "Artikelns titel"}</p>
                <p className="truncate text-xs text-primary/80">
                  lindqvistholmgren.se/artiklar/{slugValue || "url-slug"}
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-fg-muted">
                  {metaDescriptionValue || excerptValue || "Ingressen visas här om inget annat anges."}
                </p>
              </div>
            </div>

            <Field label="SEO-titel (valfritt)" hint="Standard: artikelns titel">
              <AutoGrowTextarea
                name="seoTitle"
                value={seoTitleValue}
                onChange={setSeoTitleValue}
                placeholder={titleValue}
                maxHeight={90}
                className={inputClasses}
              />
            </Field>
            <Field label="Metabeskrivning (valfritt)" hint="Standard: ingressen">
              <AutoGrowTextarea
                name="metaDescription"
                value={metaDescriptionValue}
                onChange={setMetaDescriptionValue}
                placeholder={excerptValue}
                maxHeight={140}
                className={inputClasses}
              />
            </Field>
            <Field label="Slug (url)">
              <input
                name="slug"
                value={slugValue}
                onChange={(event) => setSlugValue(event.target.value)}
                readOnly={isEditing}
                required
                placeholder="min-artikel"
                className={inputClasses}
              />
            </Field>
          </Card>
        </div>

        {tab === "innehall" && (
          <div className="hidden lg:block">
            <div className="sticky top-20 flex flex-col gap-6">
              {currentModule && (
                <div className="overflow-hidden rounded-2xl bg-surface shadow-card ring-1 ring-line">
                  <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${badgeClasses[currentModule.accent]}`}>
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-label text-fg-subtle">Modul {currentModule.number}</p>
                      <p className="truncate text-sm font-semibold text-fg">{currentModule.name}</p>
                    </div>
                  </div>
                  <ol className="max-h-72 overflow-y-auto py-1">
                    {lessonsInModule.map((l, i) => {
                      const current = i === position;
                      const content = (
                        <>
                          <span className="w-7 shrink-0 font-display text-xs font-semibold tabular-nums text-fg-subtle">
                            {currentModule.number}.{i + 1}
                          </span>
                          <span className={`min-w-0 flex-1 truncate ${current ? "font-semibold text-fg" : "text-fg-muted"}`}>{current ? titleValue || l.title : l.title}</span>
                          {l.status !== "publicerad" && (
                            <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${articleStatusClasses[l.status] ?? ""}`}>{articleStatusLabels[l.status]}</span>
                          )}
                        </>
                      );
                      return (
                        <li key={l.slug}>
                          {current || l.slug === "__ny" ? (
                            <span className="flex items-center gap-2 bg-pine-50 px-4 py-2 text-sm ring-1 ring-inset ring-pine-100">{content}</span>
                          ) : (
                            <Link href={`/admin/artiklar/${l.slug}`} onClick={leave} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-fg/[0.03]">
                              {content}
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                  <div className="flex border-t border-line text-xs">
                    {prev && prev.slug !== "__ny" ? (
                      <Link href={`/admin/artiklar/${prev.slug}`} onClick={leave} className="flex flex-1 items-center gap-1 px-3 py-2.5 text-fg-muted hover:text-fg">
                        <ChevronLeft size={14} />
                        Föregående
                      </Link>
                    ) : (
                      <span className="flex-1" />
                    )}
                    {next && next.slug !== "__ny" && (
                      <Link href={`/admin/artiklar/${next.slug}`} onClick={leave} className="flex items-center gap-1 px-3 py-2.5 text-fg-muted hover:text-fg">
                        Nästa
                        <ChevronRight size={14} />
                      </Link>
                    )}
                  </div>
                  <p className="flex items-center gap-1.5 border-t border-line bg-surface-sunken px-4 py-2 text-[11px] text-fg-subtle">
                    <GraduationCap size={12} />
                    Ändra ordning i Kunskapsbankens kursvy.
                  </p>
                </div>
              )}
              <div>
              <span className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Artikelstruktur</span>
              <div className="mt-3">
                <ArticleOutline headings={outline} />
              </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {structureOpen && (
        <div role="dialog" aria-label="Artikelstruktur" className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink-950/40" onClick={() => setStructureOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[70vh] overflow-y-auto rounded-t-2xl border-t border-line bg-canvas p-5 shadow-pop">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-label text-fg-subtle">Artikelstruktur</span>
              <button
                type="button"
                onClick={() => setStructureOpen(false)}
                aria-label="Stäng"
                className="flex h-7 w-7 items-center justify-center rounded-full text-fg-muted hover:text-fg"
              >
                <X size={16} strokeWidth={2.25} />
              </button>
            </div>
            <div className="mt-3">
              <ArticleOutline headings={outline} onNavigate={() => setStructureOpen(false)} />
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
