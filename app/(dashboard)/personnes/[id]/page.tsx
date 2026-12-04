import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission, hasPermission } from "@/lib/auth/permissions";
import { getPersonDetail, PASTORAL_STATUS_LABELS, listAssignableUsers } from "@/lib/pastoral";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  addInteractionAction,
  createTaskAction,
  setTaskStatusAction,
  updatePastoralStatusAction,
  archivePersonAction,
} from "../actions";
import { PERMISSIONS } from "@/lib/permissions";
import { formatDateFR, formatDateTimeFR } from "@/lib/utils";
import type { PastoralStatus } from "@prisma/client";

export const metadata = { title: "Fiche personne" };
export const dynamic = "force-dynamic";

const TASK_STATUS_LABELS: Record<string, string> = {
  A_FAIRE: "À faire",
  EN_COURS: "En cours",
  TERMINEE: "Terminée",
  ANNULEE: "Annulée",
};

export default async function PersonneDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePermission("people:read");
  const { id } = await params;
  const person = await getPersonDetail(id);
  if (!person || person.archivedAt) notFound();

  const canInteractions = hasPermission(user, PERMISSIONS.INTERACTIONS_WRITE);
  const canTasks = hasPermission(user, PERMISSIONS.TASKS_WRITE);
  const canPeopleWrite = hasPermission(user, PERMISSIONS.PEOPLE_WRITE);
  const users = canTasks || canPeopleWrite ? await listAssignableUsers() : [];

  const fullName =
    [person.firstName, person.lastName].filter(Boolean).join(" ") ||
    person.preferredName;

  const openTasks = person.followUpTasks.filter(
    (t) => t.status === "A_FAIRE" || t.status === "EN_COURS"
  );
  const now = new Date();
  const overdue = openTasks.filter((t) => t.dueAt < now);

  return (
    <div className="space-y-6">
      {/* En-tête fiche */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/personnes" className="text-sm text-brand-navy-700 dark:text-brand-gold-300 hover:underline">
            ← Personnes suivies
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-ink-900">{fullName}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant="gold">{PASTORAL_STATUS_LABELS[person.pastoralStatus]}</Badge>
            {person.source && <Badge variant="outline">Source : {person.source}</Badge>}
            {overdue.length > 0 && <Badge variant="danger">{overdue.length} tâche(s) en retard</Badge>}
          </div>
        </div>
        {canPeopleWrite && (
          <div className="flex gap-2">
            <form action={archivePersonAction.bind(null, person.id)}>
              <Button type="submit" variant="outline" size="sm">
                Archiver la fiche
              </Button>
            </form>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Colonne gauche : identité + consentement + statut */}
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Coordonnées</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {person.contactChannel && (
                <p><span className="text-ink-secondary">Contact :</span> {person.contactChannel} — {person.contactValue ?? "—"}</p>
              )}
              {person.city && <p><span className="text-ink-secondary">Ville :</span> {person.city}</p>}
              <p><span className="text-ink-secondary">Responsable :</span> {person.assignedTo?.displayName ?? "Non assigné"}</p>
              <p><span className="text-ink-secondary">Depuis :</span> {formatDateFR(person.createdAt)}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Consentement</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span>Recontact</span>
                <Badge variant={person.consentStatus === "DONNE" ? "success" : "outline"}>
                  {person.consentStatus === "DONNE" ? "Donné" : person.consentStatus === "RETIRE" ? "Retiré" : "Expiré"}
                </Badge>
              </div>
              {person.consentAt && (
                <p className="text-xs text-ink-secondary">
                  Depuis le {formatDateFR(person.consentAt)} — texte v{person.consentTextVersion ?? "?"}
                </p>
              )}
              {person.consentRecords.map((c) => (
                <div key={c.id} className="border-t border-border pt-2 text-xs text-ink-secondary">
                  {c.purpose} · {c.status} · v{c.version} · {formatDateFR(c.capturedAt)}
                  {c.withdrawnAt && ` · retiré le ${formatDateFR(c.withdrawnAt)}`}
                </div>
              ))}
            </CardContent>
          </Card>

          {canPeopleWrite && (
            <Card>
              <CardHeader><CardTitle className="text-base">Statut pastoral</CardTitle></CardHeader>
              <CardContent>
                <form action={updatePastoralStatusAction} className="space-y-2">
                  <input type="hidden" name="personId" value={person.id} />
                  <select
                    name="status"
                    defaultValue={person.pastoralStatus}
                    className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                  >
                    {(Object.keys(PASTORAL_STATUS_LABELS) as PastoralStatus[]).map((s) => (
                      <option key={s} value={s}>{PASTORAL_STATUS_LABELS[s]}</option>
                    ))}
                  </select>
                  <Button type="submit" variant="outline" size="sm" className="w-full">
                    Mettre à jour
                  </Button>
                </form>
                <p className="mt-2 text-xs text-ink-secondary">
                  Statuts opérationnels — jamais de qualification stigmatisante.
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Colonne droite : tâches + interactions */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader><CardTitle className="text-base">Prochaines actions ({openTasks.length})</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {openTasks.length === 0 && (
                <p className="text-sm text-ink-secondary">Aucune tâche en cours.</p>
              )}
              {openTasks.map((t) => {
                const isLate = t.dueAt < now;
                return (
                  <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm">
                    <div>
                      <p className="font-medium text-ink-900">{t.title}</p>
                      <p className="text-xs text-ink-secondary">
                        {isLate ? "⚠ En retard — " : "Échéance : "}
                        {formatDateTimeFR(t.dueAt)} · {t.assignedTo.displayName} · {t.priority} · {TASK_STATUS_LABELS[t.status]}
                      </p>
                    </div>
                    {canTasks && (
                      <div className="flex gap-2">
                        {t.status === "A_FAIRE" && (
                          <form action={setTaskStatusAction}>
                            <input type="hidden" name="taskId" value={t.id} />
                            <input type="hidden" name="status" value="EN_COURS" />
                            <Button type="submit" variant="outline" size="sm">Démarrer</Button>
                          </form>
                        )}
                        <form action={setTaskStatusAction}>
                          <input type="hidden" name="taskId" value={t.id} />
                          <input type="hidden" name="status" value="TERMINEE" />
                          <Button type="submit" size="sm">Terminer</Button>
                        </form>
                      </div>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {canTasks && (
            <Card>
              <CardHeader><CardTitle className="text-base">Créer une tâche</CardTitle></CardHeader>
              <CardContent>
                <form action={createTaskAction} className="grid gap-3 sm:grid-cols-2">
                  <input type="hidden" name="personId" value={person.id} />
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="taskTitle">Action à mener</Label>
                    <Input id="taskTitle" name="title" required placeholder="ex. Appeler pour prendre des nouvelles" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="dueAt">Échéance</Label>
                    <Input id="dueAt" name="dueAt" type="datetime-local" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="priority">Priorité</Label>
                    <select id="priority" name="priority" className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm">
                      <option value="BASSE">Basse</option>
                      <option value="NORMALE" selected>Normale</option>
                      <option value="HAUTE">Haute</option>
                      <option value="URGENTE">Urgente</option>
                    </select>
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="assignedTo">Assigné à</Label>
                    <select id="assignedTo" name="assignedToId" className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm">
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>{u.displayName}</option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <Button type="submit" size="sm">Ajouter la tâche</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle className="text-base">Interactions ({person.interactions.length})</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {canInteractions && (
                <form action={addInteractionAction} className="space-y-3 rounded-lg bg-surface-50 p-4">
                  <input type="hidden" name="personId" value={person.id} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="itype">Type</Label>
                      <select id="itype" name="type" className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm">
                        <option value="appel">Appel téléphonique</option>
                        <option value="visite">Visite</option>
                        <option value="message">Message</option>
                        <option value="rencontre">Rencontre</option>
                        <option value="autre">Autre</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ivis">Visibilité</Label>
                      <select id="ivis" name="visibilityScope" className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm">
                        <option value="EQUIPE_SUIVI">Équipe de suivi</option>
                        <option value="RESTREINT">Restreint</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="isummary">Résumé factuel et respectueux</Label>
                    <Textarea id="isummary" name="summary" rows={3} required placeholder="Ce qui s'est passé, sans jugement ni qualification…" />
                  </div>
                  <Button type="submit" size="sm">Consigner l'interaction</Button>
                </form>
              )}

              <ol className="space-y-3">
                {person.interactions.map((i) => (
                  <li key={i.id} className="rounded-lg border border-border p-3 text-sm">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-medium capitalize text-ink-900">{i.type}</span>
                      <span className="text-xs text-ink-secondary">
                        {formatDateTimeFR(i.occurredAt)} · {i.author.displayName}
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-line text-ink-900">{i.summary}</p>
                    <p className="mt-1 text-xs text-ink-secondary">Visibilité : {i.visibilityScope}</p>
                  </li>
                ))}
                {person.interactions.length === 0 && (
                  <li className="text-sm text-ink-secondary">Aucune interaction consignée.</li>
                )}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
