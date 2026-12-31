import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Images, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TryAgainButton } from "@/components/shared/try-again-button";
import { getI18n } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Hors ligne",
  robots: { index: false, follow: false },
};

/** Page de repli hors-ligne : précachée par le service worker. */
export default async function OfflinePage() {
  const { lang, t } = await getI18n();

  return (
    <section className="relative overflow-hidden bg-navy-gradient text-white grain">
      <div className="halo -left-20 top-10 h-72 w-72 bg-brand-gold-500/20" aria-hidden />
      <div className="halo -bottom-24 right-0 h-80 w-80 bg-brand-navy-500/40" aria-hidden />
      <div className="relative mx-auto flex max-w-2xl flex-col items-center px-4 py-28 text-center sm:px-6">
        <span className="flex h-20 w-20 items-center justify-center rounded-full border border-brand-gold-400/40 bg-brand-gold-500/15 text-brand-gold-300 shadow-[0_0_60px_-10px_rgba(217,165,20,0.5)]">
          <WifiOff className="size-9" aria-hidden />
        </span>
        <h1 className="mt-8 font-display text-3xl font-semibold sm:text-5xl">
          {lang === "en" ? "You are offline" : "Vous êtes hors ligne"}
        </h1>
        <p className="mt-5 max-w-md leading-relaxed text-white/70">
          {t.pwa.offline}
        </p>
        <p className="mt-3 max-w-md text-sm text-white/50">
          {lang === "en"
            ? "The pages you already visited remain available. Reconnect to see the latest news."
            : "Les pages déjà consultées restent accessibles. Reconnectez-vous pour voir les dernières actualités."}
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Button asChild variant="gold" size="lg">
            <Link href="/">{t.nav.accueil}</Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
          >
            <Link href="/evenements">
              <CalendarDays className="size-4" aria-hidden />
              {lang === "en" ? "Events" : "Événements"}
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
          >
            <Link href="/galerie">
              <Images className="size-4" aria-hidden />
              {lang === "en" ? "Gallery" : "Galerie"}
            </Link>
          </Button>
        </div>
        <p className="mt-8">
          <TryAgainButton label={lang === "en" ? "Try again" : "Réessayer"} />
        </p>
      </div>
    </section>
  );
}
