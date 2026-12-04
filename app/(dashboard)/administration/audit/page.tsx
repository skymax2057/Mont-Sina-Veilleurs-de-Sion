import Link from "next/link";
import { requirePermission } from "@/lib/auth/permissions";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PageHeader } from "@/components/shared/page-header";
import { PERMISSIONS } from "@/lib/permissions";
import { formatDateTimeFR } from "@/lib/utils";

export const metadata = { title: "Journal d'audit" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

const ENTITY_TYPES = ["Person", "Interaction", "FollowUpTask", "Content", "User", "Role", "MediaAsset", "AuditLog"];

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; entite?: string; action?: string }>;
}) {
  await requirePermission(PERMISSIONS.AUDIT_READ);
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const entityType = ENTITY_TYPES.includes(sp.entite ?? "") ? sp.entite : undefined;
  const action = sp.action?.trim() || undefined;

  const where = {
    ...(entityType ? { entityType } : {}),
    ...(action ? { action: { contains: action, mode: "insensitive" as const } } : {}),
  };

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { occurredAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { actor: { select: { displayName: true, email: true } } },
    }),
    prisma.auditLog.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const qs = (p: number) => {
    const params = new URLSearchParams();
    if (entityType) params.set("entite", entityType);
    if (action) params.set("action", action);
    params.set("page", String(p));
    return `/administration/audit?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Journal d'audit"
        description="Journal append-only des actions sensibles : qui, quoi, quand, objet. Les IP sont hashées et aucun export n'est disponible."
      />

      <form method="get" className="flex flex-wrap gap-3">
        <Select
          name="entite"
          defaultValue={entityType ?? ""}
          className="w-full sm:w-52"
          aria-label="Filtrer par type d'entité"
        >
          <option value="">Toutes les entités</option>
          {ENTITY_TYPES.map((entity) => (
            <option key={entity} value={entity}>{entity}</option>
          ))}
        </Select>
        <Input
          type="search"
          name="action"
          defaultValue={action ?? ""}
          placeholder="Action (ex. person.created)"
          className="w-full sm:w-64"
          aria-label="Filtrer par action"
        />
        <Button type="submit" variant="outline" size="sm">Filtrer</Button>
      </form>

      <p className="text-xs text-ink-secondary">
        {total} entrée{total > 1 ? "s" : ""} — page {page} / {totalPages}
      </p>

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-subtle/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Acteur</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Entité</th>
              <th className="px-4 py-3">Détails</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-ink-secondary">
                  Aucune entrée ne correspond à ces critères.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="border-b border-border/70 last:border-0 hover:bg-surface-muted/50">
                  <td className="whitespace-nowrap px-4 py-3 text-ink-secondary">
                    {formatDateTimeFR(log.occurredAt)}
                  </td>
                  <td className="px-4 py-3">
                    {log.actor ? (
                      <>
                        <p className="font-medium text-ink-900">{log.actor.displayName}</p>
                        <p className="text-xs text-ink-secondary">{log.actor.email}</p>
                      </>
                    ) : (
                      <Badge variant="outline">Système / public</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <code className="rounded bg-surface-50 px-1.5 py-0.5 text-xs text-brand-navy-700 dark:text-brand-gold-300">
                      {log.action}
                    </code>
                  </td>
                  <td className="px-4 py-3 text-ink-secondary">
                    {log.entityType}
                    {log.entityId && (
                      <span className="block max-w-40 truncate text-xs" title={log.entityId}>
                        {log.entityId}
                      </span>
                    )}
                  </td>
                  <td className="max-w-64 px-4 py-3">
                    {log.metadata ? (
                      <code className="block truncate text-xs text-ink-secondary" title={JSON.stringify(log.metadata)}>
                        {JSON.stringify(log.metadata)}
                      </code>
                    ) : (
                      <span className="text-xs text-ink-secondary">—</span>
                    )}
                    {log.ipHash && (
                      <span className="text-[10px] text-muted-foreground" title="Empreinte IP hashée">
                        ip:{log.ipHash.slice(0, 8)}…
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          {page > 1 && (
            <Button asChild variant="outline" size="sm">
              <Link href={qs(page - 1)}>← Précédent</Link>
            </Button>
          )}
          {page < totalPages && (
            <Button asChild variant="outline" size="sm">
              <Link href={qs(page + 1)}>Suivant →</Link>
            </Button>
          )}
        </div>
      )}

      <Card>
        <CardContent className="py-4 text-xs text-ink-secondary">
          Conformément à la politique de confidentialité, le journal est en
          lecture seule et l'export est désactivé par défaut. Toute tentative
          de modification serait elle-même journalisée.
        </CardContent>
      </Card>
    </div>
  );
}
