import Link from "next/link";
import { requirePermission, hasPermission } from "@/lib/auth/permissions";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PERMISSIONS } from "@/lib/permissions";
import { formatDateTimeFR } from "@/lib/utils";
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

function entityHref(n: { entityType: string | null; entityId: string | null }) {
  if (!n.entityType || !n.entityId) return null;
  if (n.entityType === "Person") return `/personnes/${n.entityId}`;
  if (n.entityType === "Content") return `/contenus/${n.entityId}`;
  if (n.entityType === "Message") return `/messages/${n.entityId}`;
  if (n.entityType === "Event") return "/contenus";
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
  const unread = notifications.filter((n) => !n.readAt).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy-900">Notifications</h1>
          <p className="mt-1 text-ink-secondary">
            {unread > 0 ? `${unread} notification${unread > 1 ? "s" : ""} non lue${unread > 1 ? "s" : ""}` : "Tout est lu. Belle journée !"}
          </p>
        </div>
        {unread > 0 && (
          <form action={markAllNotificationsReadAction}>
            <Button type="submit" variant="outline" size="sm">
              Tout marquer comme lu
            </Button>
          </form>
        )}
      </div>

      {notifications.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-ink-secondary">
            Aucune notification pour le moment.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => {
            const href = entityHref(n);
            const allowed =
              n.entityType === "Person" ? canPeople : n.entityType === "Content" ? canContent : true;
            const inner = (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className={`text-sm ${n.readAt ? "text-ink-secondary" : "font-medium text-ink-900"}`}>
                    {TYPE_LABELS[n.type] ?? n.type}
                  </p>
                  <p className="text-xs text-ink-secondary">{formatDateTimeFR(n.createdAt)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {!n.readAt && <Badge variant="gold">Nouvelle</Badge>}
                  {!n.readAt && (
                    <form action={markNotificationReadAction}>
                      <input type="hidden" name="id" value={n.id} />
                      <Button type="submit" variant="ghost" size="sm">
                        Marquer lue
                      </Button>
                    </form>
                  )}
                </div>
              </div>
            );
            return (
              <Card key={n.id} className={!n.readAt ? "border-brand-gold-500/40" : ""}>
                <CardContent className="py-3">
                  {href && allowed ? <Link href={href} className="block hover:opacity-80">{inner}</Link> : inner}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
