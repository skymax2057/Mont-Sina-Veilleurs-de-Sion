import Link from "next/link";
import Image from "next/image";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-brand-navy-900 text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-3">
            <Image
              src="/logo-mont-sinai.jpg"
              alt=""
              width={48}
              height={48}
              className="h-12 w-12 rounded-full object-cover"
            />
            <div>
              <p className="font-semibold">Veilleurs de Sion</p>
              <p className="text-sm text-white/70">
                Centre d'Impact Mondial Prophétique
              </p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Accueillir. Informer. Relier. Accompagner.
          </p>
        </div>

        <nav aria-label="Liens utiles">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-gold-300">
            Liens utiles
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-white/80">
            <li><Link href="/#mission" className="hover:text-white">Notre mission</Link></li>
            <li><Link href="/evenements" className="hover:text-white">Événements</Link></li>
            <li><Link href="/annonces" className="hover:text-white">Annonces</Link></li>
            <li><Link href="/affiches" className="hover:text-white">Affiches</Link></li>
            <li><Link href="/#contact" className="hover:text-white">Nous contacter</Link></li>
          </ul>
        </nav>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-gold-300">
            Confidentialité
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/70">
            Vos données nous sont confiées avec soin. Nous collectons le
            minimum nécessaire, avec votre accord, et ne partageons jamais vos
            informations sans votre consentement.
          </p>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">
        © {new Date().getFullYear()} Veilleurs de Sion — Église Mont-Sinaï. Tous droits réservés.
      </div>
    </footer>
  );
}
