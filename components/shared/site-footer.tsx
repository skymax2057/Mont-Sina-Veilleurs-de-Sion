import Link from "next/link";
import Image from "next/image";
import { ArrowUp, ArrowRight, Clock, Mail, MapPin, Navigation } from "lucide-react";
import { getI18n } from "@/lib/i18n";
import { getSocialLinks } from "@/lib/social-links";
import { NewsletterForm } from "@/components/shared/newsletter-form";

// Recherche Google Maps publique (aucune clé API requise).
const MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent("Église Sion, Mindoubé 2, Libreville, Gabon");

export async function SiteFooter() {
  const { lang, t } = await getI18n();
  const socials = getSocialLinks();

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
              <ul className="mt-5 space-y-1.5 text-sm">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="group -mx-2 inline-flex items-center gap-2 rounded-lg px-2 py-2 text-white/65 transition-colors hover:bg-white/5 hover:text-brand-gold-300"
                    >
                      <span className="h-px w-0 bg-brand-gold-400 transition-all duration-300 group-hover:w-3" aria-hidden />
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          {/* Plan d'accès — carte verre */}
          <div className="glass-dark rounded-3xl p-6">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-brand-gold-300">
              <Navigation className="size-4" aria-hidden />
              {t.footer.acces}
            </h2>
            <div className="mt-5 space-y-3 text-sm text-white/70">
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-brand-gold-400/80" aria-hidden />
                <span>
                  Église Sion
                  <br />
                  Mindoubé 2 — Libreville, Gabon
                </span>
              </p>
              <p className="flex items-start gap-2.5">
                <Clock className="mt-0.5 size-4 shrink-0 text-brand-gold-400/80" aria-hidden />
                <span>
                  {t.footer.dim}
                  <br />
                  {t.footer.mer}
                </span>
              </p>
            </div>
            <a
              href={MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-gold-gradient px-5 py-2.5 text-sm font-semibold text-brand-navy-900 shadow-lg shadow-brand-gold-500/25 transition-all hover:-translate-y-0.5 hover:brightness-110"
            >
              {t.footer.itineraire}
              <ArrowRight className="size-4" aria-hidden />
            </a>
            <p className="mt-4 border-t border-white/10 pt-4 text-xs leading-relaxed text-white/45">
              {t.footer.confidentialite}
            </p>
          </div>
        </div>

        {/* Bandeau newsletter + réseaux */}
        <div className="mt-14 grid gap-10 border-t border-white/10 pt-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <h2 className="font-display text-2xl font-semibold">{t.footer.newsletterTitle}</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/60">
              {t.footer.newsletterDesc}
            </p>
            {socials.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/45">
                  {t.footer.followUs}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {socials.map(({ label, href, external }) => (
                    <a
                      key={label}
                      href={href}
                      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white/70 transition-all hover:-translate-y-0.5 hover:border-brand-gold-400/60 hover:text-brand-gold-300"
                    >
                      {label}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
          <NewsletterForm
            lang={lang}
            labels={{
              placeholder: t.footer.newsletterPlaceholder,
              button: t.footer.newsletterButton,
            }}
          />
        </div>

        {/* Barre basse */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-7 sm:flex-row">
          <p className="text-xs text-white/45">
            © {new Date().getFullYear()} Veilleurs de Sion — Église Sion. {t.footer.droits}
          </p>
          <div className="flex items-center gap-6">
            <p className="font-display text-sm italic text-white/40">{t.footer.citation}</p>
            <a
              href="#contenu"
              className="group inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-white/60 transition-all hover:border-brand-gold-400/50 hover:text-brand-gold-300"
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
