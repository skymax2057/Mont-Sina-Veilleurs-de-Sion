import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission, getSessionUser, hasPermission } from "@/lib/auth/permissions";
import { getContentForEdit } from "@/lib/content-admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { TYPE_LABELS } from "@/components/shared/content-card";
import {
  submitForReviewAction,
  publishContentAction,
  rejectContentAction,
  archiveContentAction,
} from "../actions";
import { PERMISSIONS } from "@/lib/permissions";
import { formatDateTimeFR } from "@/lib/utils";
import {
  getEventRegistrationStats,
  listEventRegistrations,
} from "@/lib/event-registrations";
import { cancelRegistrationAction } from "../registration-actions";

export const metadata = { title: "Détail contenu" };
export const dynamic = "force-dynamic";

export default async function ContenuDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  await requirePermission("content:read");
  const user = await getSessionUser();
  const { id } = await params;
  const { erreur } = await searchParams;

  const content = await getContentForEdit(id);
  if (!content) notFound();

  const canWrite = hasPermission(user, PERMISSIONS.CONTENT_WRITE);
  const canPublish = hasPermission(user, PERMISSIONS.CONTENT_PUBLISH);
  const canArchive = hasPermission(user, PERMISSIONS.CONTENT_ARCHIVE);
  const isAuthor = content.authorId === user?.id;
  const editable = ["BROUILLON", "REJETE", "A_VALIDER"].includes(content.status);
  const canEdit = editable && (isAuthor || canPublish) && canWrite;
  const canSubmit = ["BROUILLON", "REJETE"].includes(content.status) && (isAuthor || canPublish) && canWrite;
  const missingAltText = Boolean(content.coverMediaId && !content.coverMedia?.altText?.trim());

  // Participants (US-14) — visible selon la permission registrations:read.
  const canSeeRegistrations = hasPermission(user, PERMISSIONS.REGISTRATIONS_READ);
  const canCancelRegistration = hasPermission(user, PERMISSIONS.REGISTRATIONS_WRITE);
  const eventId = content.event?.id;
  const [regStats, registrations] =
    eventId && canSeeRegistrations
      ? await Promise.all([
          getEventRegistrationStats(eventId),
          listEventRegistrations(eventId),
        ])
      : [null, [] as Awaited<ReturnType<typeof listEventRegistrations>>];

  const erreurMessages: Record<string, string> = {
    "alt-text-requis": "La publication est bloquée : le visuel doit avoir un texte alternatif.",
    "motif-requis": "Un motif de rejet (5 caractères minimum) est obligatoire.",
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/contenus" className="text-sm text-brand-navy-700 dark:text-brand-gold-300 hover:underline">
            ← Tous les contenus
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-ink-900">{content.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant="outline">{TYPE_LABELS[content.type]}</Badge>
            {content.category && <Badge variant="outline">{content.category}</Badge>}
            <StatusBadge status={content.status} />
          </div>
        </div>
        {canEdit && (
          <Button asChild variant="outline">
            <Link href={`/contenus/${content.id}/edit`}>Modifier</Link>
          </Button>
        )}
      </div>

      {erreur && erreurMessages[erreur] && (
        <p className="rounded-lg bg-danger/10 px-4 py-2 text-sm text-danger" role="alert">
          {erreurMessages[erreur]}
        </p>
      )}

      {content.status === "REJETE" && content.rejectionReason && (
        <Card className="border-danger/30 bg-danger/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-danger">Motif du rejet</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-ink-900">{content.rejectionReason}</CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Contenu</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          {content.summary && <p className="text-ink-900">{content.summary}</p>}
          {content.body && <p className="whitespace-pre-line text-ink-900">{content.body}</p>}
          {!content.summary && !content.body && (
            <p className="text-ink-secondary">Aucun texte pour le moment.</p>
          )}
          <dl className="grid gap-2 border-t border-border pt-3 sm:grid-cols-2">
            <div><dt className="text-xs text-ink-secondary">Auteur</dt><dd>{content.author.displayName}</dd></div>
            <div><dt className="text-xs text-ink-secondary">Slug public</dt><dd><code>/{content.type === "EVENEMENT" ? "evenements" : content.type === "POSTER" ? "affiches" : "annonces"}/{content.slug}</code></dd></div>
            {content.publishedAt && <div><dt className="text-xs text-ink-secondary">Publié le</dt><dd>{formatDateTimeFR(content.publishedAt)}</dd></div>}
            {content.expiresAt && <div><dt className="text-xs text-ink-secondary">Expire le</dt><dd>{formatDateTimeFR(content.expiresAt)}</dd></div>}
          </dl>
        </CardContent>
      </Card>

      {content.event && (
        <Card>
          <CardHeader><CardTitle className="text-base">Événement</CardTitle></CardHeader>
          <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
            <p><span className="text-ink-secondary">Début :</span> {formatDateTimeFR(content.event.startsAt)}</p>
            {content.event.endsAt && <p><span className="text-ink-secondary">Fin :</span> {formatDateTimeFR(content.event.endsAt)}</p>}
            {content.event.locationName && <p><span className="text-ink-secondary">Lieu :</span> {content.event.locationName}</p>}
            {content.event.locationAddress && <p><span className="text-ink-secondary">Adresse :</span> {content.event.locationAddress}</p>}
            <p><span className="text-ink-secondary">Inscription :</span> {content.event.registrationEnabled ? "ouverte" : "fermée"}</p>
          </CardContent>
        </Card>
      )}

      {eventId && content.event?.registrationEnabled && canSeeRegistrations && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Inscriptions
              {regStats && (
                <span className="ml-2 text-sm font-normal text-ink-secondary">
                  {regStats.confirmedCount} inscrit(s)
                  {content.event.capacity ? ` / ${content.event.capacity} places` : ""}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {registrations.length === 0 ? (
              <p className="text-sm text-ink-secondary">Aucune inscription pour le moment.</p>
            ) : (
              <ul className="divide-y divide-border">
                {registrations.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <div>
                      <p className="font-medium text-ink-900">
                        {r.firstName} {r.lastName}
                        {r.guests > 0 && (
                          <span className="ml-1 text-ink-secondary">(+{r.guests} invité{r.guests > 1 ? "s" : ""})</span>
                        )}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {r.email}
                        {r.phone ? ` · ${r.phone}` : ""} · {formatDateTimeFR(r.createdAt)}
                      </p>
                      {r.message && <p className="mt-1 text-xs text-ink-secondary">« {r.message} »</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={r.status === "CONFIRME" ? "success" : "outline"}>
                        {r.status === "CONFIRME" ? "Confirmée" : "Annulée"}
                      </Badge>
                      {r.status === "CONFIRME" && canCancelRegistration && (
                        <form action={cancelRegistrationAction.bind(null, r.id, content.id)}>
                          <Button type="submit" variant="outline" size="sm">
                            Annuler
                          </Button>
                        </form>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {content.coverMedia && (
        <Card>
          <CardHeader><CardTitle className="text-base">Visuel</CardTitle></CardHeader>
          <CardContent className="text-sm">
            <p>Texte alternatif : <em>{content.coverMedia.altText || "— manquant —"}</em></p>
            {content.coverMedia.copyrightNote && (
              <p className="mt-1 text-ink-secondary">Droits : {content.coverMedia.copyrightNote}</p>
            )}
            {missingAltText && (
              <p className="mt-2 text-danger">⚠ Alt text obligatoire avant publication.</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Actions contextuelles */}
      <Card>
        <CardHeader><CardTitle className="text-base">Actions</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {canSubmit && (
            <form action={submitForReviewAction.bind(null, content.id)}>
              <Button type="submit">Soumettre à validation</Button>
            </form>
          )}

          {content.status === "A_VALIDER" && canPublish && (
            <div className="flex flex-wrap items-center gap-3">
              <form action={publishContentAction.bind(null, content.id)}>
                <Button type="submit" disabled={missingAltText}>
                  Publier
                </Button>
              </form>
              {missingAltText && (
                <span className="text-xs text-ink-secondary">Alt text requis</span>
              )}
            </div>
          )}

          {content.status === "A_VALIDER" && canPublish && (
            <form action={rejectContentAction.bind(null, content.id)} className="space-y-2">
              <Label htmlFor="reason" className="text-sm">Motif de rejet (visible par l'auteur)</Label>
              <div className="flex gap-2">
                <input
                  id="reason"
                  name="reason"
                  required
                  minLength={5}
                  placeholder="Expliquez pourquoi ce contenu est rejeté…"
                  className="flex h-10 flex-1 rounded-lg border border-border px-3 text-sm"
                />
                <Button type="submit" variant="danger" size="sm">Rejeter</Button>
              </div>
            </form>
          )}

          {content.status !== "ARCHIVE" && canArchive && (
            <form action={archiveContentAction.bind(null, content.id)}>
              <Button type="submit" variant="outline" size="sm">
                Archiver (jamais supprimé)
              </Button>
            </form>
          )}

          {!canSubmit && !canPublish && !canArchive && (
            <p className="text-sm text-ink-secondary">
              Aucune action disponible pour votre rôle sur ce statut.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Timeline */}
      {content.statusHistory.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Historique des statuts</CardTitle></CardHeader>
          <CardContent>
            <ol className="space-y-3">
              {content.statusHistory.map((h) => (
                <li key={h.id} className="flex flex-wrap items-baseline gap-2 text-sm">
                  <span className="text-ink-secondary">{formatDateTimeFR(h.createdAt)}</span>
                  <span>
                    {STATUS_SHORT[h.fromStatus]} → <strong>{STATUS_SHORT[h.toStatus]}</strong>
                  </span>
                  {h.actor && <span className="text-ink-secondary">par {h.actor.displayName}</span>}
                  {h.note && <span className="text-ink-secondary">— {h.note}</span>}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

const STATUS_SHORT: Record<string, string> = {
  BROUILLON: "Brouillon",
  A_VALIDER: "À valider",
  PUBLIE: "Publié",
  REJETE: "Rejeté",
  ARCHIVE: "Archivé",
};
