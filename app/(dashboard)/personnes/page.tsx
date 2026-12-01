import Link from "next/link";
import { requirePermission, hasPermission } from "@/lib/auth/permissions";
import { listPersons, PASTORAL_STATUS_LABELS } from "@/lib/pastoral";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PERMISSIONS } from "@/lib/permissions";
import { formatDateFR } from "@/lib/utils";
import type { PastoralStatus } from "@prisma/client";

export const metadata = { title: "Personnes" };
export const dynamic = "force-dynamic";

const STATUS_VARIANT: Record<PastoralStatus, "default" | "gold" | "success" | "outline" | "danger"> = {
  NOUVEAU: "gold",
  PREMIER_CONTACT: "default",
  EN_ACCOMPAGNEMENT: "default",
  ACTIF: "success",
  A_REPRENDRE: "outline",
  ARCHIVE: "outline",
};

const STATUTS: PastoralStatus[] = [
  "NOUVEAU",
  "PREMIER_CONTACT",
  "EN_ACCOMPAGNEMENT",
  "ACTIF",
  "A_REPRENDRE",
];

export default async function PersonnesPage({
  searchParams,
}: {
  searchParams: Promise<{ statut?: string; q?: string }>;
}) {
  const user = await requirePermission("people:read");
  const sp = await searchParams;
  const status = STATUTS.includes(sp.statut as PastoralStatus)
    ? (sp.statut as PastoralStatus)
    : undefined;

  const persons = await listPersons({ status, q: sp.q });
  const canWrite = hasPermission(user, PERMISSIONS.PEOPLE_WRITE);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy-900">Personnes suivies</h1>
          <p className="mt-1 text-ink-secondary">
            Fiches confidentielles : seules les informations nécessaires au
            suivi pastoral sont affichées, selon vos permissions.
          </p>
        </div>
        {canWrite && (
          <Button asChild>
            <Link href="/personnes/nouveau">Nouvelle personne</Link>
          </Button>
        )}
      </div>

      <form method="get" className="flex flex-wrap gap-3">
        <input
          type="search"
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Rechercher un nom…"
          className="h-10 w-56 rounded-lg border border-slate-300 bg-white px-3 text-sm"
        />
        <select
          name="statut"
          defaultValue={status ?? ""}
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"
          aria-label="Filtrer par statut pastoral"
        >
          <option value="">Tous les statuts</option>
          {STATUTS.map((s) => (
            <option key={s} value={s}>{PASTORAL_STATUS_LABELS[s]}</option>
          ))}
        </select>
        <Button type="submit" variant="outline" size="sm">Filtrer</Button>
      </form>

      {persons.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-ink-secondary">
            Aucune personne ne correspond à ces critères.
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-ink-secondary">
                <th className="px-4 py-3">Nom</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Responsable</th>
                <th className="px-4 py-3">Depuis</th>
              </tr>
            </thead>
            <tbody>
              {persons.map((p) => {
                const name =
                  [p.firstName, p.lastName].filter(Boolean).join(" ") ||
                  p.preferredName ||
                  "—";
                return (
                  <tr key={p.id} className="border-b border-slate-100 last:border-0 hover:bg-surface-50">
                    <td className="px-4 py-3">
                      <Link href={`/personnes/${p.id}`} className="font-medium text-brand-navy-700 hover:underline">
                        {name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-ink-secondary">
                      {p.contactChannel ? `${p.contactChannel} · ${p.contactValue ?? ""}` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={STATUS_VARIANT[p.pastoralStatus]}>
                        {PASTORAL_STATUS_LABELS[p.pastoralStatus]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-ink-secondary">
                      {p.assignedTo?.displayName ?? "Non assigné"}
                    </td>
                    <td className="px-4 py-3 text-ink-secondary">{formatDateFR(p.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
