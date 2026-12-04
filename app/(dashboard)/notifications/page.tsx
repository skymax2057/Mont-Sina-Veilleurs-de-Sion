import Link from "next/link";
import { Bell } from "lucide-react";
import { requirePermission, hasPermission } from "@/lib/auth/permissions";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PERMISSIONS } from "@/lib/permissions";
import { formatDateTimeFR } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { markNotificationReadAction, markAllNotificationsReadAction } from "./actions";

export const metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

const TYPE_LABELS: Record<string, string> = {
  "task.assigned": "Tâche assignée",
  "task.status_changed": "Tâche mise à jour",
  "person.new_contact": "Nouveau contact",
  "content.submitted": "Contenu soumis",
  "content.approved": "Contenu approuvé",
  "content.rejected": "Contenu rejeté",
  "content.published": "Contenu publié",
  "content.archived": "Contenu archivé",
  "event.registration": "Nouvelle inscription",
  "message.new": "Nouveau message",
};

function entityHref(notification: { entityType: string | null; entityId: string | null }) {
  if (!notification.entityType || !notification.entityId) return null;
  if (notification.entityType === "Person") return `/personnes/${notification.entityId}`;
  if (notification.entityType === "Content") return `/contenus/${notification.entityId}`;
  if (notification.entityType === "Message") return `/messages/${notification.entityId}`;
  if (notification.entityType === "Event") return "/contenus";
  return null;
}

export default async function NotificationsPage() {
  const user = await requirePermission(PERMISSIONS.NOTIFICATIONS_READ);
  const canPeople = hasPermission(user, PERMISSIONS.PEOPLE_READ);
  const canContent = hasPermission(user, PERMISSIONS.CONTENT_READ);

  const notifications = await prisma.notification.findMany({
    where: { recipientId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const unread = notifications.filter((notification) => !notification.readAt).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description={
          unread > 0
            ? `${unread} notification${unread > 1 ? "s" : ""} non lue${unread > 1 ? "s" : ""}`
            : "Tout est lu. Belle journée !"
        }
        actions={
          unread > 0 ? (
            <form action={markAllNotificationsReadAction}>
              <Button type="submit" variant="outline" size="sm">
                Tout marquer comme lu
              </Button>
            </form>
          ) : undefined
        }
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" aria-hidden />}
          title="Aucune notification"
          description="Aucune notification pour le moment."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => {
            const href = entityHref(notification);
            const allowed =
              notification.entityType === "Person"
                ? canPeople
                : notification.entityType === "Content"
                  ? canContent
                  : true;
            const inner = (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className={`text-sm ${notification.readAt ? "text-muted-foreground" : "font-semibold text-foreground"}`}>
                    {TYPE_LABELS[notification.type] ?? notification.type}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatDateTimeFR(notification.createdAt)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {!notification.readAt && <Badge variant="gold">Nouvelle</Badge>}
                  {!notification.readAt && (
                    <form action={markNotificationReadAction}>
                      <input type="hidden" name="id" value={notification.id} />
                      <Button type="submit" variant="ghost" size="sm">
                        Marquer lue
                      </Button>
                    </form>
                  )}
                </div>
              </div>
            );
            return (
              <Card
                key={notification.id}
                className={!notification.readAt ? "border-brand-gold-500/40 bg-brand-gold-100/30 dark:bg-brand-gold-500/10" : "border-border bg-surface"}
              >
                <CardContent className="py-3">
                  {href && allowed ? (
                    <Link href={href} className="block rounded-lg hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500">
                      {inner}
                    </Link>
                  ) : (
                    inner
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
