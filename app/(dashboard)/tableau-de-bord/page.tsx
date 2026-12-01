import Link from "next/link";
import { getSessionUser, hasPermission } from "@/lib/auth/permissions";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/lib/permissions";
import { formatDateTimeFR } from "@/lib/utils";

export const metadata = { title: "Tableau de bord" };
export const dynamic = "force-dynamic";

export default async function TableauDeBordPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  const user = await getSessionUser();
  const { erreur } = await searchParams;
  const now = new Date();
  const in7days = new Date(now.getTime() + 7 * 86400000);

  const canTasks = hasPermission(user, PERMISSIONS.TASKS_READ);
  const canPeople = hasPermission(user, PERMISSIONS.PEOPLE_READ);
  const canPublish = hasPermission(user, PERMISSIONS.CONTENT_PUBLISH);
  const canNotify = hasPermission(user, PERMISSIONS.NOTIFICATIONS_READ);

  const [tasksLate, tasksUpcoming, newContacts, toReview, unreadNotifs] = await Promise.all([
    canTasks
      ? prisma.followUpTask.count({
          where: { assignedToId: user?.id, status: { in: ["A_FAIRE", "EN_COURS"] }, dueAt: { lt: now } },
        })
      : 0,
    canTasks
      ? prisma.followUpTask.findMany({
          where: {
            assignedToId: user?.id,
            status: { in: ["A_FAIRE", "EN_COURS"] },
            dueAt: { gte: now, lte: in7days },
          },
          include: { person: { select: { id: true, preferredName: true, firstName: true, lastName: true } } },
          orderBy: { dueAt: "asc" },
          take: 10,
        })
      : [],
    canPeople
      ? prisma.person.count({ where: { pastoralStatus: "NOUVEAU", archivedAt: null } })
      : 0,
    canPublish
      ? prisma.content.count({ where: { status: "A_VALIDER" } })
      : 0,
    canNotify && user
      ? prisma.notification.findMany({
          where: { recipientId: user.id, readAt: null },
          orderBy: { createdAt: "desc" },
          take: 5,
        })
      : Promise.resolve([]),
  ]);

  const counters = [
    { label: "Tâches en retard", value: tasksLate, perm: canTasks, href: "/personnes" },
    { label: "Tâches sous 7 jours", value: tasksUpcoming.length, perm: canTasks, href: "/personnes" },
    { label: "Nouveaux contacts", value: newContacts, perm: canPeople, href: "/personnes" },
    { label: "Contenus à valider", value: toReview, perm: canPublish, href: "/contenus?statut=A_VALIDER" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy-900">Bonjour {user?.name}</h1>
        <p className="mt-1 text-ink-secondary">
          Voici vos priorités du jour. Chaque action est traçable et réversible.
        </p>
      </div>

      {erreur === "acces-refuse" && (
        <p className="rounded-lg bg-danger/10 px-4 py-2 text-sm text-danger" role="alert">
          Vous n'avez pas accès à cette section.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {counters.map((c) => (
          <Link key={c.label} href={c.perm ? c.href : "#"}>
            <Card className={c.perm ? "transition-shadow hover:shadow-md" : "opacity-60"}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-ink-secondary">
                  {c.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-brand-navy-900">{c.perm ? c.value : "—"}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Mes prochaines actions</CardTitle>
          <Button asChild variant="outline" size="sm">
            <Link href="/personnes">Voir les personnes</Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {tasksUpcoming.length === 0 ? (
            <p className="text-sm text-ink-secondary">
              Aucune tâche à venir sous 7 jours. Belle semaine !
            </p>
          ) : (
            tasksUpcoming.map((t) => {
              const isLate = t.dueAt < now;
              const pname =
                [t.person.firstName, t.person.lastName].filter(Boolean).join(" ") ||
                t.person.preferredName;
              return (
                <Link
                  key={t.id}
                  href={`/personnes/${t.person.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 p-3 text-sm hover:bg-surface-50"
                >
                  <div>
                    <p className="font-medium text-ink-900">{t.title}</p>
                    <p className="text-xs text-ink-secondary">
                      {pname} · {formatDateTimeFR(t.dueAt)}
                    </p>
                  </div>
                  <Badge variant={isLate ? "danger" : "outline"}>
                    {isLate ? "En retard" : "À venir"}
                  </Badge>
                </Link>
              );
            })
          )}
        </CardContent>
      </Card>

      {canNotify && unreadNotifs.length > 0 && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Notifications récentes</CardTitle>
            <Button asChild variant="outline" size="sm">
              <Link href="/notifications">Tout voir</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {unreadNotifs.map((n) => (
              <Link
                key={n.id}
                href="/notifications"
                className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm hover:bg-surface-50"
              >
                <span className="text-ink-900">{n.type.replace(/[._]/g, " ")}</span>
                <span className="text-xs text-ink-secondary">{formatDateTimeFR(n.createdAt)}</span>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
