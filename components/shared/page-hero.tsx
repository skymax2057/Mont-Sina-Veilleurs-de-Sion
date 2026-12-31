import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ListenButton } from "@/components/shared/listen-button";
import { getI18n } from "@/lib/i18n";

type Crumb = { label: string; href?: string };

type PageHeroProps = {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  /** Image de fond (chemin public ou URL média) */
  image?: string | null;
  imageAlt?: string;
  /** Fil d'Ariane : dernier élément sans href = page courante */
  crumbs?: Crumb[];
  /** Classes additionnelles pour l'image de fond (ex. opacité) */
  imageClassName?: string;
  /** Badges, boutons ou encarts sous la description */
  children?: ReactNode;
  className?: string;
  compact?: boolean;
  /** Affiche un bouton « Écouter » qui lit le texte à voix haute */
  listen?: boolean;
  /** Texte lu par « Écouter » (défaut : eyebrow + description) */
  listenText?: string;
};

/** Hero de page unifié : navy profond, grain, image de fond optionnelle, eyebrow or. */
export async function PageHero({
  eyebrow,
  title,
  description,
  image,
  imageAlt = "",
  crumbs,
  imageClassName,
  children,
  className,
  compact = false,
  listen = false,
  listenText,
}: PageHeroProps) {
  const { lang, t } = listen ? await getI18n() : { lang: "fr" as const, t: null };
  const spoken =
    listenText ?? [eyebrow, description].filter(Boolean).join(". ");

  return (
    <section
      className={cn(
        // -mt : le hero navy remonte sous la pilule de header flottante
        "relative -mt-[4.25rem] overflow-hidden bg-navy-gradient text-white grain",
        className
      )}
    >
      {!image && (
        <div className="halo -top-32 right-[10%] h-80 w-80 bg-brand-gold-500/15" aria-hidden />
      )}
      {image && (
        <>
          <Image
            src={image}
            alt={imageAlt}
            fill
            priority
            className={cn("animate-ken-burns object-cover", imageClassName ?? "opacity-25")}
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-brand-navy-900/60 via-brand-navy-900/70 to-brand-navy-900" />
        </>
      )}
      <div
        className={cn(
          "relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8",
          compact ? "py-12 sm:py-16" : "py-16 sm:py-28"
        )}
      >
        {crumbs && crumbs.length > 0 && (
          <nav aria-label="Fil d'Ariane" className="mb-6">
            <ol className="flex flex-wrap items-center gap-2 text-xs text-white/60">
              {crumbs.map((c, i) => (
                <li key={i} className="flex items-center gap-2">
                  {i > 0 && <span aria-hidden className="text-brand-gold-400">/</span>}
                  {c.href ? (
                    <Link href={c.href} className="transition-colors hover:text-brand-gold-300">
                      {c.label}
                    </Link>
                  ) : (
                    <span className="text-white/90" aria-current="page">{c.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        {eyebrow && <p className="eyebrow text-brand-gold-300">{eyebrow}</p>}
        <h1
          className={cn(
            "font-display font-semibold leading-[1.1] text-balance",
            compact ? "mt-3 max-w-3xl text-3xl sm:text-4xl" : "mt-5 max-w-4xl text-4xl sm:text-5xl lg:text-6xl"
          )}
        >
          {title}
        </h1>
        {description && (
          <p
            className={cn(
              "mt-5 max-w-2xl leading-relaxed text-white/75",
              compact ? "text-base" : "text-lg"
            )}
          >
            {description}
          </p>
        )}
        {listen && spoken && t && (
          <div className="mt-6">
            <ListenButton
              text={spoken}
              locale={lang === "en" ? "en-US" : "fr-FR"}
              label={t.a11y.listen}
              stopLabel={t.a11y.stop}
            />
          </div>
        )}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </section>
  );
}
