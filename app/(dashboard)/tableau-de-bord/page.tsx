import Link from "next/link";
import {
  AlarmClock,
  Bell,
  CalendarClock,
  FileCheck2,
  UserPlus,
} from "lucide-react";
import { getSessionUser, hasPermission } from "@/lib/auth/permissions";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/lib/permissions";
import { formatDateTimeFR } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { StatusMessage } from "@/components/shared/status-message";
import { StatCard } from "@/components/dashboard/stat-card";
import { ProgressCard } from "@/components/dashboard/progress-card";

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

  const [tasksLate, tasksSoon, tasksCompleted, tasksOpen, actionTasks, newContacts, toReview, unreadNotifs] =
    await Promise.all([
      canTasks && user
        ? prisma.followUpTask.count({
            where: {
              assignedToId: user.id,
              status: { in: ["A_FAIRE", "EN_COURS"] },
              dueAt: { lt: now },
            },
          })
        : 0,
      canTasks && user
        ? prisma.followUpTask.count({
            where: {
              assignedToId: user.id,
              status: { in: ["A_FAIRE", "EN_COURS"] },
              dueAt: { gte: now, lte: in7days },
            },
          })
        : 0,
      canTasks && user
        ? prisma.followUpTask.count({
            where: { assignedToId: user.id, status: "TERMINEE" },
          })
        : 0,
      canTasks && user
        ? prisma.followUpTask.count({
            where: { assignedToId: user.id, status: { in: ["A_FAIRE", "EN_COURS"] } },
          })
        : 0,
      canTasks && user
        ? prisma.followUpTask.findMany({
            where: {
              assignedToId: user.id,
              status: { in: ["A_FAIRE", "EN_COURS"] },
              dueAt: { lte: in7days },
            },
            include: {
              person: { select: { id: true, preferredName: true, firstName: true, lastName: true } },
            },
            orderBy: { dueAt: "asc" },
            take: 8,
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
    {
      label: "Tâches en retard",
      value: tasksLate,
      icon: <AlarmClock className="h-5 w-5" aria-hidden />,
      href: "/personnes",
      hint: "Suivi pastoral à reprendre",
    },
    {
      label: "Tâches sous 7 jours",
      value: tasksSoon,
      icon: <CalendarClock className="h-5 w-5" aria-hidden />,
      href: "/personnes",
      hint: "Échéances proches",
    },
    {
      label: "Nouveaux contacts",
      value: newContacts,
      icon: <UserPlus className="h-5 w-5" aria-hidden />,
      href: "/personnes",
      hint: "Fiches à accueillir",
    },
    {
      label: "Contenus à valider",
      value: toReview,
      icon: <FileCheck2 className="h-5 w-5" aria-hidden />,
      href: "/contenus?statut=A_VALIDER",
      hint: "Brouillons en attente",
    },
  ].filter((counter) =>
    counter.label === "Tâches en retard" || counter.label === "Tâches sous 7 jours"
      ? canTasks
      : counter.label === "Nouveaux contacts"
        ? canPeople
        : canPublish
  );

  const taskTotal = tasksCompleted + tasksOpen;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Bonjour ${user?.name ?? ""}`.trim()}
        description="Voici vos priorités du jour. Chaque action est traçable et réversible."
      />

      {erreur === "acces-refuse" && (
        <StatusMessage variant="error">
          Vous n'avez pas accès à cette section.
        </StatusMessage>
      )}

      {counters.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {counters.map((counter) => (
            <StatCard
              key={counter.label}
              label={counter.label}
              value={counter.value}
              icon={counter.icon}
              href={counter.href}
              hint={counter.hint}
            />
          ))}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card className="border-border bg-surface">
          <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
            <CardTitle className="text-lg">Mes prochaines actions</CardTitle>
            {canPeople && (
              <Button asChild variant="outline" size="sm">
                <Link href="/personnes">Voir les personnes</Link>
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            {actionTasks.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface-subtle px-4 py-10 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- illustration décorative */}
                <img
                  src="/images/empty-state-dove.png"
                  alt=""
                  className="mb-3 h-20 w-20 object-contain opacity-70"
                />
                <p className="text-sm font-medium text-foreground">Aucune action urgente</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {canTasks
                    ? "Aucune tâche à venir sous 7 jours. Belle semaine !"
                    : "Vous n'avez pas accès aux tâches assignées."}
                </p>
              </div>
            ) : (
              actionTasks.map((task) => {
                const isLate = task.dueAt < now;
                const personName =
                  [task.person.firstName, task.person.lastName].filter(Boolean).join(" ") ||
                  task.person.preferredName;
                return (
                  <Link
                    key={task.id}
                    href={`/personnes/${task.person.id}`}
                    className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 transition-colors hover:border-brand-gold-500/50 hover:bg-brand-gold-100/40 dark:bg-brand-gold-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{task.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {personName} · {formatDateTimeFR(task.dueAt)}
                      </p>
                    </div>
                    <Badge variant={isLate ? "danger" : "gold"}>
                      {isLate ? "En retard" : "À venir"}
                    </Badge>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          {canTasks && (
            <ProgressCard
              title="Avancement des tâches"
              completed={tasksCompleted}
              total={taskTotal}
              href="/personnes"
              emptyLabel="Aucune tâche assignée pour le moment."
            />
          )}
          {canNotify && unreadNotifs.length === 0 && (
            <Card className="border-border bg-surface">
              <CardContent className="flex items-center gap-3 py-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-success/10 text-success">
                  <Bell className="h-5 w-5" aria-hidden />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Notifications à jour</p>
                  <p className="text-xs text-muted-foreground">Aucune notification non lue.</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {canNotify && unreadNotifs.length > 0 && (
        <Card className="border-border bg-surface">
          <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
            <CardTitle className="text-lg">Notifications récentes</CardTitle>
            <Button asChild variant="outline" size="sm">
              <Link href="/notifications">Tout voir</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {unreadNotifs.map((notification) => (
              <Link
                key={notification.id}
                href="/notifications"
                className="flex items-center justify-between gap-3 rounded-2xl border border-border px-4 py-3 text-sm transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500"
              >
                <span className="min-w-0 truncate font-medium text-foreground">
                  {notification.type.replace(/[._]/g, " ")}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatDateTimeFR(notification.createdAt)}
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
