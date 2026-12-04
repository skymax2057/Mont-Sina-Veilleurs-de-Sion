import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublishedContentBySlug } from "@/lib/content";
import { Badge } from "@/components/ui/badge";
import { getI18n } from "@/lib/i18n";
import { mediaPublicUrl } from "@/lib/storage";
import { formatDateFR } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const content = await getPublishedContentBySlug(slug);
  if (!content || content.type !== "POSTER") return { title: "Affiche introuvable" };
  return { title: content.title, description: content.summary ?? undefined };
}

export default async function AfficheDetailPage({ params }: Props) {
  const { slug } = await params;
  const [{ lang, t }, content] = await Promise.all([
    getI18n(),
    getPublishedContentBySlug(slug),
  ]);
  if (!content || content.type !== "POSTER") notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link href="/affiches" className="text-sm text-brand-navy-700 dark:text-brand-gold-300 hover:underline">
        ← {t.lists.affiches.title}
      </Link>
      <header className="mt-4">
        <Badge variant="gold">{lang === "en" ? "Poster" : "Affiche"}</Badge>
        <h1 className="mt-3 font-display text-3xl font-semibold text-ink-900">{content.title}</h1>
        {content.publishedAt && (
          <p className="mt-2 text-sm text-ink-secondary">
            {t.lists.detail.publieLe} {formatDateFR(content.publishedAt)}
          </p>
        )}
      </header>
      {content.coverMedia && (
        <div className="relative mt-6 aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface-50">
          <Image
            src={mediaPublicUrl(content.coverMedia.storageKey)}
            alt={content.coverMedia.altText}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 768px"
            priority
          />
        </div>
      )}
      {content.summary && (
        <p className="mt-4 text-lg leading-relaxed text-ink-900">{content.summary}</p>
      )}
      {content.body && (
        <div className="mt-6 space-y-4 whitespace-pre-line leading-relaxed text-ink-900">
          {content.body}
        </div>
      )}
    </article>
  );
}
