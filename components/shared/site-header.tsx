import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/shared/language-switcher";
import { MobileNav } from "@/components/shared/mobile-nav";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { FacileToggle } from "@/components/shared/facile-toggle";

export async function SiteHeader() {
  const { lang, t } = await getI18n();
  const NAV = [
    { href: "/a-propos", label: t.nav.aPropos },
    { href: "/evenements", label: t.nav.evenements },
    { href: "/annonces", label: t.nav.annonces },
    { href: "/galerie", label: t.nav.galerie },
    { href: "/faq", label: t.nav.faq },
    { href: "/contact", label: t.nav.contact },
  ];

  return (
    <header className="sticky top-3 z-40 px-3 sm:top-4 sm:px-5">
      <div className="glass-dark mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-4 rounded-full border border-white/10 bg-brand-navy-900/70 px-4 shadow-premium backdrop-blur-xl sm:px-6">
        <Link href="/" className="group flex items-center gap-3">
          <span className="relative">
            <Image
              src="/logo-sion.jpg"
              alt="Logo Église Sion"
              width={48}
              height={48}
              className="h-12 w-12 rounded-full object-cover ring-2 ring-brand-gold-500/60 transition-shadow group-hover:ring-brand-gold-300"
              priority
            />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-base font-semibold tracking-wide text-white">
              Veilleurs de Sion
            </span>
            <span className="block text-[11px] uppercase tracking-[0.18em] text-brand-gold-300/80">
              Église Sion · C.I.M.P
            </span>
          </span>
        </Link>

        <nav
          className="hidden items-center gap-7 lg:flex"
          aria-label="Navigation principale"
        >
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group relative text-sm font-medium text-white/75 transition-colors hover:text-white"
            >
              {item.label}
              <span className="absolute -bottom-1.5 left-0 h-px w-0 bg-brand-gold-400 transition-all duration-300 group-hover:w-full" />
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <FacileToggle className="hidden sm:inline-flex" />
          <ThemeToggle dark />
          <LanguageSwitcher lang={lang} dark />
          <Button asChild variant="ghost" size="sm" className="hidden text-white/80 hover:bg-white/10 hover:text-white md:inline-flex">
            <Link href="/connexion">{t.nav.connexion}</Link>
          </Button>
          <Button asChild size="sm" variant="gold" className="hidden sm:inline-flex">
            <Link href="/contact">{t.nav.nousContacter}</Link>
          </Button>
          <MobileNav
            items={[...NAV, { href: "/connexion", label: t.nav.connexion }]}
            dark
            label="Ouvrir la navigation"
            footer={
              <div className="flex justify-center gap-2 py-1">
                <FacileToggle />
                <ThemeToggle dark />
              </div>
            }
          />
        </div>
      </div>
    </header>
  );
}
