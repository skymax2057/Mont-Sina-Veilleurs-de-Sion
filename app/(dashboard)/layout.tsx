import Link from "next/link";
import Image from "next/image";
import { getSessionUser } from "@/lib/auth/permissions";
import { signOut } from "@/auth";
import { Button } from "@/components/ui/button";
import { ROLE_LABELS, type RoleCode } from "@/lib/permissions";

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
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-ink-900">{user?.name ?? "—"}</p>
              <p className="text-xs text-ink-secondary">
                {(user?.roles ?? [])
                  .map((r) => ROLE_LABELS[r as RoleCode] ?? r)
                  .join(" · ") || "Aucun rôle"}
              </p>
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
