import Link from "next/link";
import { FileText } from "lucide-react";
import { requirePermission, hasPermission } from "@/lib/auth/permissions";
import { listContents, STATUS_LABELS } from "@/lib/content-admin";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/shared/status-badge";
import { TYPE_LABELS } from "@/components/shared/content-card";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { PERMISSIONS } from "@/lib/permissions";
import { formatDateFR } from "@/lib/utils";
import type { ContentStatus, ContentType } from "@prisma/client";

export const metadata = { title: "Contenus" };
export const dynamic = "force-dynamic";

const STATUS_OPTIONS: ContentStatus[] = ["BROUILLON", "A_VALIDER", "PUBLIE", "REJETE", "ARCHIVE"];
const TYPE_OPTIONS: ContentType[] = ["ANNONCE", "EVENEMENT", "POSTER"];

export default async function ContenusPage({
  searchParams,
}: {
  searchParams: Promise<{ statut?: string; type?: string }>;
}) {
  const user = await requirePermission("content:read");
  const sp = await searchParams;
  const status = STATUS_OPTIONS.includes(sp.statut as ContentStatus)
    ? (sp.statut as ContentStatus)
    : undefined;
  const type = TYPE_OPTIONS.includes(sp.type as ContentType)
    ? (sp.type as ContentType)
    : undefined;

  const contents = await listContents({ status, type });
  const canWrite = hasPermission(user, PERMISSIONS.CONTENT_WRITE);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contenus éditoriaux"
        description="Cycle de vie : brouillon → à valider → publié → archivé. Un auteur crée, un valideur publie."
        actions={
          canWrite ? (
            <Button asChild>
              <Link href="/contenus/nouveau">Nouveau contenu</Link>
            </Button>
          ) : undefined
        }
      />

      <form method="get" className="flex flex-wrap gap-3">
        <Select
          name="statut"
          defaultValue={status ?? ""}
          className="w-full sm:w-48"
          aria-label="Filtrer par statut"
        >
          <option value="">Tous les statuts</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </Select>
        <Select
          name="type"
          defaultValue={type ?? ""}
          className="w-full sm:w-44"
          aria-label="Filtrer par type"
        >
          <option value="">Tous les types</option>
          {TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>{TYPE_LABELS[t]}</option>
          ))}
        </Select>
        <Button type="submit" variant="outline" size="sm">Filtrer</Button>
      </form>

      {contents.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" aria-hidden />}
          title="Aucun contenu trouvé"
          description="Aucun contenu ne correspond à ces filtres."
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-border bg-surface md:block">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-subtle/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">Titre</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3">Auteur</th>
                  <th className="px-4 py-3">Mis à jour</th>
                  <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {contents.map((content) => (
                  <tr key={content.id} className="border-b border-border/70 last:border-0 hover:bg-surface-muted/50">
                    <td className="px-4 py-3">
                      <Link href={`/contenus/${content.id}`} className="font-semibold text-brand-navy-700 dark:text-brand-gold-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500">
                        {content.title}
                      </Link>
                      {content.category && (
                        <span className="ml-2 text-xs text-muted-foreground">{content.category}</span>
                      )}
                    </td>
                    <td className="px-4 py-3"><Badge variant="outline">{TYPE_LABELS[content.type]}</Badge></td>
                    <td className="px-4 py-3"><StatusBadge status={content.status} /></td>
                    <td className="px-4 py-3 text-muted-foreground">{content.author.displayName}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDateFR(content.updatedAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/contenus/${content.id}`}
                        className="inline-flex items-center gap-1 text-sm font-medium text-brand-navy-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500 dark:text-brand-gold-300"
                      >
                        Ouvrir
                        <span aria-hidden>→</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {contents.map((content) => (
              <Card key={content.id} className="border-border bg-surface">
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/contenus/${content.id}`} className="font-semibold text-brand-navy-700 dark:text-brand-gold-300 hover:underline">
                        {content.title}
                      </Link>
                      {content.category && (
                        <p className="mt-1 text-xs text-muted-foreground">{content.category}</p>
                      )}
                    </div>
                    <StatusBadge status={content.status} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{TYPE_LABELS[content.type]}</Badge>
                      <span>{content.author.displayName}</span>
                      <span>· {formatDateFR(content.updatedAt)}</span>
                    </div>
                    <Link
                      href={`/contenus/${content.id}`}
                      className="inline-flex items-center gap-1 text-sm font-medium text-brand-navy-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500 dark:text-brand-gold-300"
                    >
                      Ouvrir
                      <span aria-hidden>→</span>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
