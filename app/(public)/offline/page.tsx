import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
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
      <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-28 text-center sm:px-6">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-gold-500/15 text-brand-gold-300">
          <WifiOff className="size-8" aria-hidden />
        </span>
        <h1 className="mt-6 font-display text-3xl font-semibold sm:text-4xl">
          {lang === "en" ? "You are offline" : "Vous êtes hors ligne"}
        </h1>
        <p className="mt-4 max-w-md leading-relaxed text-white/75">
          {t.pwa.offline}
        </p>
        <Button asChild variant="gold" className="mt-8">
          <Link href="/">{t.nav.accueil}</Link>
        </Button>
      </div>
    </section>
  );
}
