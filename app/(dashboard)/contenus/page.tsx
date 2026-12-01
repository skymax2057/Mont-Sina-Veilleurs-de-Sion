import Link from "next/link";
import { requirePermission, hasPermission } from "@/lib/auth/permissions";
import { listContents, STATUS_LABELS } from "@/lib/content-admin";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { TYPE_LABELS } from "@/components/shared/content-card";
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy-900">Contenus éditoriaux</h1>
          <p className="mt-1 text-ink-secondary">
            Cycle de vie : brouillon → à valider → publié → archivé. Un auteur
            crée, un valideur publie.
          </p>
        </div>
        {canWrite && (
          <Button asChild>
            <Link href="/contenus/nouveau">Nouveau contenu</Link>
          </Button>
        )}
      </div>

      <form method="get" className="flex flex-wrap gap-3">
        <select
          name="statut"
          defaultValue={status ?? ""}
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"
          aria-label="Filtrer par statut"
        >
          <option value="">Tous les statuts</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
        <select
          name="type"
          defaultValue={type ?? ""}
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"
          aria-label="Filtrer par type"
        >
          <option value="">Tous les types</option>
          {TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>{TYPE_LABELS[t]}</option>
          ))}
        </select>
        <Button type="submit" variant="outline" size="sm">Filtrer</Button>
      </form>

      {contents.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-ink-secondary">
            Aucun contenu ne correspond à ces filtres.
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-ink-secondary">
                <th className="px-4 py-3">Titre</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Auteur</th>
                <th className="px-4 py-3">Mis à jour</th>
              </tr>
            </thead>
            <tbody>
              {contents.map((c) => (
                <tr key={c.id} className="border-b border-slate-100 last:border-0 hover:bg-surface-50">
                  <td className="px-4 py-3">
                    <Link href={`/contenus/${c.id}`} className="font-medium text-brand-navy-700 hover:underline">
                      {c.title}
                    </Link>
                    {c.category && (
                      <span className="ml-2 text-xs text-ink-secondary">{c.category}</span>
                    )}
                  </td>
                  <td className="px-4 py-3"><Badge variant="outline">{TYPE_LABELS[c.type]}</Badge></td>
                  <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                  <td className="px-4 py-3 text-ink-secondary">{c.author.displayName}</td>
                  <td className="px-4 py-3 text-ink-secondary">{formatDateFR(c.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
