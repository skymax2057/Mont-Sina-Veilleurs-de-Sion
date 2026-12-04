import Link from "next/link";
import { requirePermission, hasPermission } from "@/lib/auth/permissions";
import { listPersons, PASTORAL_STATUS_LABELS } from "@/lib/pastoral";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PERMISSIONS } from "@/lib/permissions";
import { formatDateFR } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Users } from "lucide-react";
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
      <PageHeader
        title="Personnes suivies"
        description="Fiches confidentielles : seules les informations nécessaires au suivi pastoral sont affichées, selon vos permissions."
        actions={
          canWrite ? (
            <Button asChild>
              <Link href="/personnes/nouveau">Nouvelle personne</Link>
            </Button>
          ) : undefined
        }
      />

      <form method="get" className="flex flex-wrap gap-3">
        <Input
          type="search"
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Rechercher un nom…"
          className="w-full sm:w-64"
          aria-label="Rechercher une personne"
        />
        <Select
          name="statut"
          defaultValue={status ?? ""}
          className="w-full sm:w-52"
          aria-label="Filtrer par statut pastoral"
        >
          <option value="">Tous les statuts</option>
          {STATUTS.map((s) => (
            <option key={s} value={s}>{PASTORAL_STATUS_LABELS[s]}</option>
          ))}
        </Select>
        <Button type="submit" variant="outline" size="sm">Filtrer</Button>
      </form>

      {persons.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" aria-hidden />}
          title="Aucune personne trouvée"
          description="Aucune personne ne correspond à ces critères."
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-border bg-surface md:block">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-subtle/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">Nom</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3">Responsable</th>
                  <th className="px-4 py-3">Depuis</th>
                </tr>
              </thead>
              <tbody>
                {persons.map((person) => {
                  const name =
                    [person.firstName, person.lastName].filter(Boolean).join(" ") ||
                    person.preferredName ||
                    "—";
                  return (
                    <tr key={person.id} className="border-b border-border/70 last:border-0 hover:bg-surface-muted/50">
                      <td className="px-4 py-3">
                        <Link href={`/personnes/${person.id}`} className="font-semibold text-brand-navy-700 dark:text-brand-gold-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500">
                          {name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {person.contactChannel ? `${person.contactChannel} · ${person.contactValue ?? ""}` : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={STATUS_VARIANT[person.pastoralStatus]}>
                          {PASTORAL_STATUS_LABELS[person.pastoralStatus]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {person.assignedTo?.displayName ?? "Non assigné"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{formatDateFR(person.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {persons.map((person) => {
              const name =
                [person.firstName, person.lastName].filter(Boolean).join(" ") ||
                person.preferredName ||
                "—";
              return (
                <Card key={person.id} className="border-border bg-surface">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link href={`/personnes/${person.id}`} className="font-semibold text-brand-navy-700 dark:text-brand-gold-300 hover:underline">
                          {name}
                        </Link>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {person.contactChannel ? `${person.contactChannel} · ${person.contactValue ?? ""}` : "Contact non renseigné"}
                        </p>
                      </div>
                      <Badge variant={STATUS_VARIANT[person.pastoralStatus]}>
                        {PASTORAL_STATUS_LABELS[person.pastoralStatus]}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                      <span>Responsable : {person.assignedTo?.displayName ?? "Non assigné"}</span>
                      <span>Depuis le {formatDateFR(person.createdAt)}</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
