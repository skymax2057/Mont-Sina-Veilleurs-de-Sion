import Link from "next/link";
import Image from "next/image";

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-brand-navy-900 px-4 text-center">
      <Image
        src="/images/priere-espoir.jpg"
        alt=""
        fill
        className="object-cover opacity-15"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-brand-navy-900/70 to-brand-navy-900/95" />
      <div className="relative space-y-6">
        <p className="font-display text-7xl font-semibold text-brand-gold-300">404</p>
        <h1 className="text-2xl font-semibold text-white">Cette page s'est égarée</h1>
        <p className="mx-auto max-w-md text-sm text-white/70">
          La page que vous cherchez n'existe pas ou n'est plus disponible.
          Revenons vous mettre en relation avec la communauté.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-lg bg-brand-gold-500 px-5 py-2.5 text-sm font-semibold text-ink-900 transition hover:bg-brand-gold-300"
          >
            Retour à l'accueil
          </Link>
          <Link
            href="/contact"
            className="rounded-lg border border-white/25 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
          >
            Nous contacter
          </Link>
        </div>
      </div>
    </div>
  );
}
