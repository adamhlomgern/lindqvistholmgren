"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  Eye,
  FolderPlus,
  GraduationCap,
  GripVertical,
  LayoutGrid,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { deleteCategory, reorderLessons, reorderModules, updateModule } from "@/lib/actions/categories";
import { accents, articleIcons, badgeClasses, type Accent } from "@/lib/articles/visuals";
import { articleStatusClasses, articleStatusIcons, articleStatusLabels } from "@/lib/articles/status";
import { readMinutes } from "@/lib/articles/course";
import { articleIconKeys } from "@/lib/constants";
import { formatRelativeSv } from "@/lib/format";
import { ArticleCardMenu } from "@/components/admin/ArticleCardMenu";
import { CategoryForm } from "@/components/admin/CategoryForm";
import type { ArticleIconKey, ArticleSummary } from "@/lib/types";
import type { ArticleCategory } from "@/lib/data/categories";

type Module = ArticleCategory & { lessons: ArticleSummary[] };

function sortLessons(cat: ArticleCategory, articles: ArticleSummary[]) {
  const order = cat.lessonOrder ?? [];
  const rank = (slug: string) => (order.indexOf(slug) === -1 ? Number.MAX_SAFE_INTEGER : order.indexOf(slug));
  return articles.filter((a) => a.category === cat.name).sort((a, b) => rank(a.slug) - rank(b.slug) || (a.date < b.date ? -1 : 1));
}

const minutes = (lessons: ArticleSummary[]) => lessons.reduce((s, l) => s + (readMinutes(l.readTime) || 0), 0);
const isLive = (a: ArticleSummary) => a.status === "publicerad" || (a.status === "schemalagd" && a.date <= new Date().toISOString().slice(0, 10));

// Kunskapsbanken i admin: samma kursupplägg som besökaren ser på /artiklar.
// Moduler (= kategorier) med numrerade lektioner, status per lektion, dra
// för att ändra ordning, redigera moduler och skapa lektioner direkt i rätt
// modul.
export function CourseManager({ categories, articles }: { categories: ArticleCategory[]; articles: ArticleSummary[] }) {
  const [modules, setModules] = useState<Module[]>(() => categories.map((c) => ({ ...c, lessons: sortLessons(c, articles) })));
  const orphans = useMemo(() => articles.filter((a) => !categories.some((c) => c.name === a.category)), [articles, categories]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [newModuleOpen, setNewModuleOpen] = useState(false);
  const [pending, start] = useTransition();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const all = modules.flatMap((m) => m.lessons);
  const live = all.filter(isLive).length;
  const drafts = all.filter((a) => a.status === "utkast").length;
  const q = query.trim().toLowerCase();
  const matches = (a: ArticleSummary) => !q || `${a.title} ${a.excerpt} ${a.tags.join(" ")}`.toLowerCase().includes(q);

  function run(action: () => Promise<{ error?: string }>) {
    setError(null);
    setSaved(false);
    start(async () => {
      const result = await action();
      if (result.error) setError(result.error);
      else {
        setSaved(true);
        setTimeout(() => setSaved(false), 1800);
      }
    });
  }

  function onModuleDrag(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const next = arrayMove(
      modules,
      modules.findIndex((m) => m.name === active.id),
      modules.findIndex((m) => m.name === over.id),
    );
    setModules(next);
    run(() => reorderModules(next.map((m) => m.name)));
  }

  function onLessons(name: string, lessons: ArticleSummary[]) {
    setModules((ms) => ms.map((m) => (m.name === name ? { ...m, lessons } : m)));
    run(() => reorderLessons(name, lessons.map((l) => l.slug)));
  }

  function onModuleChange(name: string, patch: Partial<Module>) {
    setModules((ms) => ms.map((m) => (m.name === name ? { ...m, ...patch, lessons: patch.name ? m.lessons.map((l) => ({ ...l, category: patch.name! })) : m.lessons } : m)));
    run(() => updateModule(name, { name: patch.name, description: patch.description ?? undefined, icon: patch.icon, accent: patch.accent }));
  }

  return (
    <div>
      {/* Översikt */}
      <div className="grid gap-3 sm:grid-cols-[1.3fr_1fr]">
        <div className="tone-pine flex items-center gap-5 rounded-3xl p-6">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-highlight">
            <GraduationCap size={26} />
          </span>
          <div className="min-w-0">
            <p className="text-sm text-fg-muted">Kunskapsbanken</p>
            <p className="font-display text-2xl font-semibold tracking-[-0.02em]">
              {modules.length} moduler · {all.length} lektioner
            </p>
            <p className="mt-0.5 text-sm text-fg-muted">
              {live} publicerade{drafts ? ` · ${drafts} utkast` : ""} · {minutes(all)} min läsning totalt
            </p>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-3 rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line">
          <label className="relative">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-subtle" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Sök bland lektionerna"
              aria-label="Sök bland lektionerna"
              className="h-10 w-full rounded-full bg-surface-sunken pl-10 pr-4 text-sm ring-1 ring-inset ring-line focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/artiklar/ny" className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover">
              <Plus size={15} strokeWidth={2.5} />
              Ny lektion
            </Link>
            <button type="button" onClick={() => setNewModuleOpen(true)} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-surface px-4 py-2 text-sm font-semibold text-fg ring-1 ring-line hover:ring-line-strong">
              <FolderPlus size={15} />
              Ny modul
            </button>
          </div>
        </div>
      </div>

      <div className="mb-3 mt-6 flex h-6 items-center justify-between gap-3 text-sm">
        <p className="text-fg-muted">Dra modulerna och lektionerna i den ordning de ska läsas. Samma ordning visas på /artiklar.</p>
        <span className="flex shrink-0 items-center gap-1.5">
          {pending && (
            <span className="flex items-center gap-1.5 text-fg-muted">
              <Loader2 size={14} className="animate-spin" />
              Sparar …
            </span>
          )}
          {saved && !pending && (
            <span className="flex items-center gap-1.5 text-pine-700">
              <Check size={14} />
              Sparat
            </span>
          )}
          {error && <span className="text-red-700">{error}</span>}
        </span>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onModuleDrag}>
        <SortableContext items={modules.map((m) => m.name)} strategy={verticalListSortingStrategy}>
          <ol className="flex flex-col gap-4">
            {modules.map((m, i) => {
              const visible = m.lessons.filter(matches);
              if (q && visible.length === 0) return null;
              return <ModuleCard key={m.name} module={m} number={i + 1} filtered={q ? visible : null} onLessons={onLessons} onChange={onModuleChange} />;
            })}
          </ol>
        </SortableContext>
      </DndContext>

      {orphans.length > 0 && (
        <section className="mt-4 rounded-3xl bg-amber-50 p-5 ring-1 ring-amber-200">
          <p className="font-medium text-amber-900">Lektioner utan modul ({orphans.length})</p>
          <p className="text-sm text-amber-900/80">Kategorin finns inte längre. Öppna lektionen och välj en modul.</p>
          <ul className="mt-3 space-y-1.5">
            {orphans.map((a) => (
              <li key={a.slug}>
                <Link href={`/admin/artiklar/${a.slug}`} className="text-sm font-medium text-amber-950 underline-offset-4 hover:underline">
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {modules.length === 0 && (
        <div className="rounded-3xl border border-dashed border-line-strong p-10 text-center">
          <BookOpen size={24} className="mx-auto text-fg-muted" />
          <p className="mt-2 text-sm text-fg-muted">Ingen modul ännu. Skapa den första så kan ni börja lägga till lektioner.</p>
        </div>
      )}

      {newModuleOpen &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink-950/40 p-4 backdrop-blur-sm" onClick={() => setNewModuleOpen(false)}>
            <div role="dialog" aria-label="Ny modul" className="w-full max-w-md rounded-3xl bg-surface p-6 shadow-pop" onClick={(e) => e.stopPropagation()}>
              <div className="mb-5 flex items-center justify-between">
                <p className="font-display text-xl font-semibold text-fg">Ny modul</p>
                <button type="button" onClick={() => setNewModuleOpen(false)} aria-label="Stäng" className="rounded-full p-1.5 text-fg-muted hover:bg-fg/5 hover:text-fg">
                  <X size={18} />
                </button>
              </div>
              <CategoryForm />
              <p className="mt-3 text-xs text-fg-subtle">Modulen syns i Kunskapsbanken så fort den har en publicerad lektion.</p>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

function ModuleCard({
  module: m,
  number,
  filtered,
  onLessons,
  onChange,
}: {
  module: Module;
  number: number;
  filtered: ArticleSummary[] | null;
  onLessons: (name: string, lessons: ArticleSummary[]) => void;
  onChange: (name: string, patch: Partial<Module>) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: m.name });
  const [open, setOpen] = useState(true);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(m.name);
  const [description, setDescription] = useState(m.description ?? "");
  const Icon = articleIcons[m.icon] ?? LayoutGrid;
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const liveCount = m.lessons.filter(isLive).length;
  const lessons = filtered ?? m.lessons;

  function onLessonDrag(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    onLessons(
      m.name,
      arrayMove(
        m.lessons,
        m.lessons.findIndex((l) => l.slug === active.id),
        m.lessons.findIndex((l) => l.slug === over.id),
      ),
    );
  }

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`overflow-hidden rounded-3xl bg-surface shadow-card ring-1 ring-line ${isDragging ? "relative z-10 shadow-pop" : ""}`}
    >
      <div className="flex items-center gap-4 px-5 py-5 sm:px-6">
        <button type="button" {...attributes} {...listeners} aria-label={`Flytta modul ${m.name}`} className="-ml-1 cursor-grab touch-none text-fg-subtle hover:text-fg active:cursor-grabbing">
          <GripVertical size={18} />
        </button>
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${badgeClasses[m.accent]}`}>
          <Icon size={22} />
        </span>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="min-w-0 flex-1 text-left">
          <span className="block text-xs font-medium uppercase tracking-label text-fg-subtle">Modul {number}</span>
          <span className="block truncate font-display text-xl font-semibold tracking-[-0.015em] text-fg">{m.name}</span>
          {m.description && !editing && <span className="block truncate text-sm text-fg-muted">{m.description}</span>}
          <span className="mt-0.5 block text-sm text-fg-subtle">
            {m.lessons.length} {m.lessons.length === 1 ? "lektion" : "lektioner"} · {minutes(m.lessons)} min
            {m.lessons.length > liveCount ? ` · ${liveCount} av ${m.lessons.length} publicerade` : ""}
          </span>
        </button>
        <span className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-fg/[0.08] sm:block" title={`${liveCount} av ${m.lessons.length} publicerade`}>
          <span className="block h-full rounded-full bg-primary" style={{ width: `${m.lessons.length ? (liveCount / m.lessons.length) * 100 : 0}%` }} />
        </span>
        <button type="button" onClick={() => setEditing((v) => !v)} aria-label="Redigera modul" className="rounded-lg p-2 text-fg-muted hover:bg-fg/5 hover:text-fg">
          {editing ? <X size={16} /> : <Pencil size={16} />}
        </button>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-label="Visa eller dölj lektioner" className="rounded-lg p-2 text-fg-muted hover:bg-fg/5 hover:text-fg">
          <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>

      {editing && (
        <div className="space-y-4 border-t border-line bg-surface-sunken px-5 py-5 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium uppercase tracking-label text-fg-muted">Namn</span>
              <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 w-full rounded-lg bg-surface px-3 py-2 text-sm text-fg ring-1 ring-inset ring-line-strong focus:outline-none focus:ring-2 focus:ring-primary" />
              {name.trim() !== m.name && <span className="mt-1 block text-xs text-fg-muted">Lektionerna flyttas med till det nya namnet.</span>}
            </label>
            <label className="block">
              <span className="text-xs font-medium uppercase tracking-label text-fg-muted">Beskrivning (visas för besökaren)</span>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="T.ex. Grunderna i hur en hemsida ger fler kunder."
                className="mt-1.5 w-full rounded-lg bg-surface px-3 py-2 text-sm text-fg ring-1 ring-inset ring-line-strong focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-start gap-6">
            <div>
              <span className="text-xs font-medium uppercase tracking-label text-fg-muted">Ikon</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {articleIconKeys.map((key: ArticleIconKey) => {
                  const I = articleIcons[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-label={key}
                      onClick={() => onChange(m.name, { icon: key })}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border ${m.icon === key ? "border-primary bg-pine-100 text-pine-800" : "border-line text-fg-muted hover:text-fg"}`}
                    >
                      <I size={15} />
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <span className="text-xs font-medium uppercase tracking-label text-fg-muted">Färg</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {accents.map((a: Accent) => (
                  <button
                    key={a}
                    type="button"
                    aria-label={a}
                    onClick={() => onChange(m.name, { accent: a })}
                    className={`h-8 w-8 rounded-full ${badgeClasses[a]} ${m.accent === a ? "ring-2 ring-fg ring-offset-2 ring-offset-surface-sunken" : ""}`}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                onChange(m.name, { name: name.trim() !== m.name ? name.trim() : undefined, description });
                setEditing(false);
              }}
              className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover"
            >
              Spara modulen
            </button>
            <form action={deleteCategory.bind(null, m.name)} onSubmit={(e) => !confirm(`Ta bort modulen "${m.name}"? Lektionerna finns kvar men hamnar utan modul.`) && e.preventDefault()}>
              <button type="submit" className="flex items-center gap-1.5 text-sm text-fg-muted hover:text-red-700">
                <Trash2 size={14} />
                Ta bort modulen
              </button>
            </form>
          </div>
        </div>
      )}

      {open && (
        <div className="border-t border-line">
          {lessons.length > 0 && (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onLessonDrag}>
              <SortableContext items={lessons.map((l) => l.slug)} strategy={verticalListSortingStrategy}>
                <ol>
                  {lessons.map((l) => (
                    <LessonRow key={l.slug} lesson={l} label={`${number}.${m.lessons.indexOf(l) + 1}`} draggable={!filtered} />
                  ))}
                </ol>
              </SortableContext>
            </DndContext>
          )}
          <Link
            href={`/admin/artiklar/ny?modul=${encodeURIComponent(m.name)}`}
            className="flex items-center gap-2 border-t border-dashed border-line px-5 py-3.5 text-sm font-medium text-fg-muted transition-colors hover:bg-fg/[0.02] hover:text-fg sm:px-6"
          >
            <Plus size={16} />
            Ny lektion i {m.name}
          </Link>
        </div>
      )}
    </li>
  );
}

function LessonRow({ lesson, label, draggable }: { lesson: ArticleSummary; label: string; draggable: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: lesson.slug, disabled: !draggable });
  const StatusIcon = articleStatusIcons[lesson.status];
  const live = isLive(lesson);
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`group flex items-center gap-3 border-b border-line bg-surface px-5 py-3 last:border-0 sm:px-6 ${isDragging ? "relative z-10 shadow-raised" : ""}`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Flytta ${lesson.title}`}
        className={`touch-none text-fg-subtle ${draggable ? "cursor-grab hover:text-fg active:cursor-grabbing" : "invisible"}`}
      >
        <GripVertical size={16} />
      </button>
      <span className="w-9 shrink-0 font-display text-sm font-semibold tabular-nums text-fg-subtle">{label}</span>
      <Link href={`/admin/artiklar/${lesson.slug}`} className="min-w-0 flex-1">
        <span className="block truncate font-medium text-fg group-hover:underline group-hover:decoration-line-strong group-hover:underline-offset-4">{lesson.title}</span>
        <span className="mt-0.5 hidden truncate text-sm text-fg-muted sm:block">{lesson.excerpt}</span>
      </Link>
      {!live && (
        <span className={`hidden items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold sm:inline-flex ${articleStatusClasses[lesson.status] ?? ""}`}>
          {StatusIcon && <StatusIcon size={11} />}
          {articleStatusLabels[lesson.status]}
          {lesson.status === "schemalagd" ? ` ${lesson.date}` : ""}
        </span>
      )}
      <span className="hidden w-16 shrink-0 items-center gap-1 text-sm tabular-nums text-fg-muted md:flex">
        <Clock size={13} />
        {readMinutes(lesson.readTime) || "–"} min
      </span>
      <span className="hidden w-24 shrink-0 text-right text-xs text-fg-subtle lg:block">{formatRelativeSv(lesson.updatedAt)}</span>
      {live && (
        <Link href={`/artiklar/${lesson.slug}`} target="_blank" aria-label="Visa live" title="Visa live" className="hidden rounded-lg p-1.5 text-fg-subtle hover:bg-fg/5 hover:text-fg sm:block">
          <Eye size={15} />
        </Link>
      )}
      <ArticleCardMenu slug={lesson.slug} title={lesson.title} status={lesson.status} />
    </li>
  );
}
