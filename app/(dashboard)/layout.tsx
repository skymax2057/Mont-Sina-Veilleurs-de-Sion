import { getSessionUser, hasPermission } from "@/lib/auth/permissions";
import { prisma } from "@/lib/prisma";
import { ROLE_LABELS, PERMISSIONS, type RoleCode } from "@/lib/permissions";
import {
  DashboardShell,
  type DashboardNavGroup,
} from "@/components/dashboard/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  const canTasks = hasPermission(user, PERMISSIONS.TASKS_READ);
  const canPeople = hasPermission(user, PERMISSIONS.PEOPLE_READ);
  const canContent = hasPermission(user, PERMISSIONS.CONTENT_READ);
  const canMedia = hasPermission(user, PERMISSIONS.MEDIA_WRITE);
  const canAdmin = hasPermission(user, PERMISSIONS.USERS_MANAGE);
  const canNotify = hasPermission(user, PERMISSIONS.NOTIFICATIONS_READ);
  const unreadCount = canNotify && user
    ? await prisma.notification.count({ where: { recipientId: user.id, readAt: null } })
    : 0;

  const groups: DashboardNavGroup[] = [
    {
      label: "Pilotage",
      items: canTasks
        ? [{ href: "/tableau-de-bord", label: "Tableau de bord", icon: "dashboard" as const }]
        : [],
    },
    {
      label: "Relation",
      items: [
        ...(canPeople
          ? [{ href: "/personnes", label: "Personnes", icon: "people" as const }]
          : []),
        { href: "/messages", label: "Messages", icon: "messages" as const },
      ],
    },
    {
      label: "Édition",
      items: [
        ...(canContent
          ? [{ href: "/contenus", label: "Contenus", icon: "content" as const }]
          : []),
        ...(canMedia
          ? [{ href: "/medias", label: "Médiathèque", icon: "media" as const }]
          : []),
      ],
    },
    {
      label: "Administration",
      items: canAdmin
        ? [
            { href: "/administration", label: "Administration", icon: "security" as const },
            { href: "/administration/newsletter", label: "Newsletter", icon: "newsletter" as const },
            { href: "/administration/audit", label: "Journal d'audit", icon: "security" as const },
          ]
        : [],
    },
  ].filter((group) => group.items.length > 0);

  return (
    <DashboardShell
      groups={groups}
      user={{
        name: user?.name ?? "Membre de l'équipe",
        roles:
          (user?.roles ?? [])
            .map((role) => ROLE_LABELS[role as RoleCode] ?? role)
            .join(" · ") || "Aucun rôle",
      }}
      unreadCount={unreadCount}
      canNotify={canNotify}
    >
      {children}
    </DashboardShell>
  );
}
