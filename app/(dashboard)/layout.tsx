import Link from "next/link";
import Image from "next/image";
import { getSessionUser, hasPermission } from "@/lib/auth/permissions";
import { prisma } from "@/lib/prisma";
import { signOut } from "@/auth";
import { Button } from "@/components/ui/button";
import { ROLE_LABELS, PERMISSIONS, type RoleCode } from "@/lib/permissions";

const NAV = [
  { href: "/tableau-de-bord", label: "Tableau de bord", permission: "tasks:read" },
  { href: "/personnes", label: "Personnes", permission: "people:read" },
  { href: "/contenus", label: "Contenus", permission: "content:read" },
  { href: "/administration", label: "Administration", permission: "users:manage" },
];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  const visibleNav = NAV.filter((item) =>
    user?.permissions.includes(item.permission)
  );
  const canNotify = hasPermission(user, PERMISSIONS.NOTIFICATIONS_READ);
  const unreadCount = canNotify && user
    ? await prisma.notification.count({ where: { recipientId: user.id, readAt: null } })
    : 0;

  return (
    <div className="flex min-h-screen flex-col bg-surface-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/tableau-de-bord" className="flex items-center gap-3">
              <Image
                src="/logo-mont-sinai.jpg"
                alt="Logo Église Mont-Sinaï"
                width={40}
                height={40}
                className="h-10 w-10 rounded-full object-cover"
              />
              <span className="leading-tight">
                <span className="block text-sm font-semibold text-brand-navy-900">
                  Veilleurs de Sion
                </span>
                <span className="block text-xs text-ink-secondary">Espace équipe</span>
              </span>
            </Link>
          </div>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigation équipe">
            <Link
              href="/messages"
              className="rounded-lg px-3 py-2 text-sm font-medium text-ink-900 hover:bg-surface-50 hover:text-brand-navy-700"
            >
              Messages
            </Link>
            {visibleNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-ink-900 hover:bg-surface-50 hover:text-brand-navy-700"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {canNotify && (
              <Link
                href="/notifications"
                className="relative rounded-lg p-2 text-ink-900 hover:bg-surface-50"
                aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} non lues)` : ""}`}
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 00-4-5.7V4.5a2 2 0 10-4 0v.8A6 6 0 006 11v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-gold-500 px-1 text-[10px] font-bold text-brand-navy-900">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Link>
            )}
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-ink-900">{user?.name ?? "—"}</p>
              <p className="text-xs text-ink-secondary">
                {(user?.roles ?? [])
                  .map((r) => ROLE_LABELS[r as RoleCode] ?? r)
                  .join(" · ") || "Aucun rôle"}
              </p>
              <Link href="/parametres/securite" className="text-xs text-brand-navy-700 underline-offset-2 hover:underline">
                Sécurité du compte
              </Link>
            </div>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <Button type="submit" variant="outline" size="sm">
                Déconnexion
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
