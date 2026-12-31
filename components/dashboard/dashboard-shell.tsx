"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Bell,
  FileText,
  Images,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquare,
  MessagesSquare,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MobileNav } from "@/components/shared/mobile-nav";
import { SkipLink } from "@/components/shared/skip-link";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { signOutAction } from "@/app/(dashboard)/actions";

const ICONS = {
  dashboard: LayoutDashboard,
  people: Users,
  content: FileText,
  media: Images,
  messages: MessagesSquare,
  notifications: Bell,
  security: ShieldCheck,
  newsletter: Mail,
  message: MessageSquare,
} as const;

type NavIcon = keyof typeof ICONS;

export type DashboardNavItem = {
  href: string;
  label: string;
  icon: NavIcon;
  badge?: number;
};

export type DashboardNavGroup = {
  label: string;
  items: DashboardNavItem[];
};

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLink({
  item,
  pathname,
  collapsed,
}: {
  item: DashboardNavItem;
  pathname: string;
  collapsed: boolean;
}) {
  const Icon = ICONS[item.icon];
  const active = isActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={collapsed ? item.label : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500",
        active
          ? "bg-brand-navy-900 text-white shadow-md shadow-brand-navy-900/25 dark:bg-brand-gold-500/15 dark:text-brand-gold-300"
          : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
      )}
    >
      {active && (
        <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-gold-gradient" />
      )}
      <Icon className={cn("h-5 w-5 shrink-0", active ? "text-brand-gold-300" : "text-muted-foreground")} aria-hidden />
      {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
      {!collapsed && item.badge != null && item.badge > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-gold-500 px-1.5 text-[10px] font-bold text-brand-navy-900">
          {item.badge > 9 ? "9+" : item.badge}
        </span>
      )}
      {collapsed && item.badge != null && item.badge > 0 && (
        <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-brand-gold-500" aria-hidden />
      )}
    </Link>
  );
}

function SidebarContent({
  groups,
  pathname,
  collapsed,
  user,
  unreadCount,
  canNotify,
}: {
  groups: DashboardNavGroup[];
  pathname: string;
  collapsed: boolean;
  user: { name: string; roles: string };
  unreadCount: number;
  canNotify: boolean;
}) {
  return (
    <>
      <div className={cn("flex items-center gap-3 px-4 pb-5 pt-5", collapsed && "justify-center px-2")}>
        <Link href="/tableau-de-bord" className="flex min-w-0 items-center gap-3">
          <Image
            src="/logo-sion.jpg"
            alt="Logo Église Sion"
            width={44}
            height={44}
            className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-brand-gold-500/50"
          />
          {!collapsed && (
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold text-foreground">Veilleurs de Sion</span>
              <span className="block text-xs text-muted-foreground">Espace équipe</span>
            </span>
          )}
        </Link>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4" aria-label="Navigation équipe">
        {groups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {group.label}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavLink key={item.href} item={item} pathname={pathname} collapsed={collapsed} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className={cn("border-t border-border p-3", collapsed && "px-2")}>
        {!collapsed && (
          <div className="mb-3 rounded-2xl bg-surface-muted/70 p-3">
            <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{user.roles}</p>
          </div>
        )}
        <div className={cn("space-y-1", collapsed && "flex flex-col items-center")}>
          {canNotify && (
            <NavLink
              item={{ href: "/notifications", label: "Notifications", icon: "notifications", badge: unreadCount }}
              pathname={pathname}
              collapsed={collapsed}
            />
          )}
          <NavLink
            item={{ href: "/parametres/securite", label: "Sécurité du compte", icon: "security" }}
            pathname={pathname}
            collapsed={collapsed}
          />
          <form action={signOutAction}>
            <button
              type="submit"
              title={collapsed ? "Déconnexion" : undefined}
              className={cn(
                "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500",
                collapsed && "justify-center px-2"
              )}
            >
              <LogOut className="h-5 w-5 shrink-0" aria-hidden />
              {!collapsed && <span>Déconnexion</span>}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

export function DashboardShell({
  groups,
  user,
  unreadCount,
  canNotify,
  children,
}: {
  groups: DashboardNavGroup[];
  user: { name: string; roles: string };
  unreadCount: number;
  canNotify: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem("veilleurs-sidebar-collapsed");
    if (stored === "1") setCollapsed(true);
  }, []);

  const mobileItems = useMemo(
    () => [
      ...groups.flatMap((group) => group.items).map(({ href, label }) => ({ href, label })),
      ...(canNotify ? [{ href: "/notifications", label: "Notifications" }] : []),
      { href: "/parametres/securite", label: "Sécurité du compte" },
    ],
    [groups, canNotify]
  );

  const mobileFooter = (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs opacity-70">{user.roles}</p>
        </div>
        <ThemeToggle />
      </div>
      <form action={signOutAction}>
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white/10 px-4 py-2.5 text-sm font-medium transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Déconnexion
        </button>
      </form>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface-subtle text-foreground">
      <header className="sticky top-3 z-40 px-3 lg:hidden">
        <div className="glass mx-auto flex min-h-14 max-w-7xl items-center justify-between gap-3 rounded-full border-border/60 px-4 py-2 shadow-premium">
          <Link href="/tableau-de-bord" className="flex min-w-0 items-center gap-3">
            <Image
              src="/logo-sion.jpg"
              alt="Logo Église Sion"
              width={40}
              height={40}
              className="h-10 w-10 rounded-full object-cover ring-2 ring-brand-gold-500/50"
            />
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold text-foreground">Veilleurs de Sion</span>
              <span className="block text-xs text-muted-foreground">Espace équipe</span>
            </span>
          </Link>
          <MobileNav
            items={mobileItems}
            label="Ouvrir la navigation équipe"
            footer={mobileFooter}
          />
        </div>
      </header>

      <div className="lg:flex lg:gap-3">
        <aside
          className={cn(
            // Sidebar flottante en verre (signature du design system)
            "sticky top-3 hidden h-[calc(100vh-1.5rem)] shrink-0 flex-col rounded-[1.5rem] border border-border/70 bg-surface/80 shadow-[0_8px_32px_-16px_rgba(7,27,74,0.18)] backdrop-blur-xl transition-[width] duration-300 lg:ml-3 lg:flex",
            collapsed ? "w-[5.25rem]" : "w-72"
          )}
        >
          <SidebarContent
            groups={groups}
            pathname={pathname}
            collapsed={collapsed}
            user={user}
            unreadCount={unreadCount}
            canNotify={canNotify}
          />
          <div className="flex items-center gap-2 border-t border-border p-3">
            <button
              type="button"
              onClick={() => {
                const next = !collapsed;
                setCollapsed(next);
                window.localStorage.setItem("veilleurs-sidebar-collapsed", next ? "1" : "0");
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl px-3 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500"
              aria-expanded={!collapsed}
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" aria-hidden /> : <PanelLeftClose className="h-4 w-4" aria-hidden />}
              {!collapsed && "Réduire le menu"}
            </button>
            <ThemeToggle className={cn(collapsed && "hidden")} />
          </div>
        </aside>

        <SkipLink label="Aller au contenu" />
        <main id="contenu" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
