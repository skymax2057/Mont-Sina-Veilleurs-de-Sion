import Link from "next/link";
import Image from "next/image";
import { ArrowUp, Clock, MapPin, Mail } from "lucide-react";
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
    <footer className="relative overflow-hidden bg-navy-gradient text-white">
      <div className="grain absolute inset-0" />
      {/* Halos dorés discrets en haut */}
      <div className="halo -top-32 left-[15%] h-72 w-72 bg-brand-gold-500/15" aria-hidden />
      <div className="halo -top-24 right-[10%] h-64 w-64 bg-brand-navy-500/30" aria-hidden />
      {/* Filet doré en bordure haute */}
      <div className="hairline-gold absolute inset-x-0 top-0" aria-hidden />

      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr]">
          {/* Marque */}
          <div>
            <div className="flex items-center gap-3.5">
              <Image
                src="/logo-sion.jpg"
                alt=""
                width={56}
                height={56}
                className="h-14 w-14 rounded-full object-cover ring-2 ring-brand-gold-500/60 shadow-lg shadow-brand-gold-500/20"
              />
              <div>
                <p className="font-display text-xl font-semibold leading-tight">
                  Veilleurs de Sion
                </p>
                <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.2em] text-brand-gold-300/80">
                  Centre d'Impact Mondial Prophétique
                </p>
              </div>
            </div>
            <p className="mt-6 max-w-xs text-sm leading-relaxed text-white/60">
              {t.footer.tagline} — {t.footer.desc}
            </p>
            <Link
              href="/contact"
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-brand-gold-500/40 bg-brand-gold-500/10 px-5 py-2.5 text-sm font-semibold text-brand-gold-300 transition-all hover:bg-brand-gold-500/20 hover:text-brand-gold-200"
            >
              <Mail className="size-4" aria-hidden />
              {t.footer.liens.contact}
            </Link>
          </div>

          {/* Colonnes de liens */}
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-gold-300">
                {col.title}
              </h2>
              <ul className="mt-5 space-y-3 text-sm">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="group inline-flex items-center gap-2 text-white/65 transition-colors hover:text-brand-gold-300"
                    >
                      <span className="h-px w-0 bg-brand-gold-400 transition-all duration-300 group-hover:w-3" aria-hidden />
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          {/* Infos pratiques — carte verre */}
          <div className="glass-dark rounded-3xl p-6">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-brand-gold-300">
              <Clock className="size-4" aria-hidden />
              {t.footer.horaires}
            </h2>
            <ul className="mt-5 space-y-3 text-sm text-white/70">
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 size-3.5 shrink-0 text-brand-gold-400/70" aria-hidden />
                {t.footer.dim}
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 size-3.5 shrink-0 text-brand-gold-400/70" aria-hidden />
                {t.footer.mer}
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-brand-gold-400/70" aria-hidden />
                {t.footer.lieu}
              </li>
            </ul>
            <p className="mt-5 border-t border-white/10 pt-4 text-xs leading-relaxed text-white/45">
              {t.footer.confidentialite}
            </p>
          </div>
        </div>

        {/* Barre basse */}
        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-7 sm:flex-row">
          <p className="text-xs text-white/45">
            © {new Date().getFullYear()} Veilleurs de Sion — Église Sion. {t.footer.droits}
          </p>
          <div className="flex items-center gap-6">
            <p className="font-display text-sm italic text-white/40">{t.footer.citation}</p>
            <a
              href="#contenu"
              className="group inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-1.5 text-xs font-medium text-white/60 transition-all hover:border-brand-gold-400/50 hover:text-brand-gold-300"
            >
              {t.footer.hautDePage}
              <ArrowUp className="size-3.5 transition-transform group-hover:-translate-y-0.5" aria-hidden />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
