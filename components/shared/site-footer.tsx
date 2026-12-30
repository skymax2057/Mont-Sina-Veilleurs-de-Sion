import Link from "next/link";
import Image from "next/image";
import { getI18n } from "@/lib/i18n";

export async function SiteFooter() {
  const { t } = await getI18n();

  const COLUMNS = [
    {
      title: t.footer.discover,
      links: [
        { href: "/a-propos", label: t.footer.liens.aPropos },
        { href: "/evenements", label: t.footer.liens.evenements },
        { href: "/annonces", label: t.footer.liens.annonces },
        { href: "/affiches", label: t.footer.liens.affiches },
        { href: "/galerie", label: t.footer.liens.galerie },
      ],
    },
    {
      title: t.footer.community,
      links: [
        { href: "/faq", label: t.footer.liens.faq },
        { href: "/contact", label: t.footer.liens.contact },
        { href: "/connexion", label: t.footer.liens.connexion },
      ],
    },
  ];

  return (
    <footer className="relative mx-3 mb-3 overflow-hidden rounded-[2rem] bg-navy-gradient text-white shadow-[0_-12px_48px_-24px_rgba(7,27,74,0.45)] sm:mx-6 lg:mx-8">
      <div className="grain absolute inset-0" />
      {/* Halos dorés discrets */}
      <div className="halo -top-24 left-1/4 h-72 w-72 bg-brand-gold-500/15" aria-hidden />
      <div className="halo -bottom-32 right-0 h-80 w-80 bg-brand-navy-500/30" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-8 lg:px-10">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <div className="flex items-center gap-3">
              <Image
                src="/logo-sion.jpg"
                alt=""
                width={52}
                height={52}
                className="h-12 w-12 rounded-full object-cover ring-2 ring-brand-gold-500/50"
              />
              <div>
                <p className="font-display text-lg font-semibold">Veilleurs de Sion</p>
                <p className="text-xs uppercase tracking-[0.16em] text-brand-gold-300/80">
                  Centre d'Impact Mondial Prophétique
                </p>
              </div>
            </div>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/65">
              {t.footer.tagline} — {t.footer.desc}
            </p>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-gold-300">
                {col.title}
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-white/70">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="transition-colors hover:text-brand-gold-300">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-gold-300">
              {t.footer.horaires}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              <li>{t.footer.dim}</li>
              <li>{t.footer.mer}</li>
              <li>{t.footer.lieu}</li>
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-white/50">
              {t.footer.confidentialite}
            </p>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-white/50 sm:flex-row">
          <p>© {new Date().getFullYear()} Veilleurs de Sion — Église Sion. {t.footer.droits}</p>
          <p className="font-display italic text-white/40">{t.footer.citation}</p>
        </div>
      </div>
    </footer>
  );
}
