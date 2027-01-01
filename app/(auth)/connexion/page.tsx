import Link from "next/link";
import Image from "next/image";
import { LoginForm } from "./login-form";

export const metadata = { title: "Connexion" };

const PROMISE = ["Accueillir.", "Informer.", "Relier.", "Accompagner."];

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; erreur?: string; reset?: string }>;
}) {
  const { callbackUrl, erreur, reset } = await searchParams;
  return (
    <div className="flex min-h-screen bg-surface">
      <aside className="relative hidden w-[42%] flex-col justify-between overflow-hidden bg-brand-navy-900 p-10 lg:flex xl:w-1/2">
        <Image
          src="/images/hero-accueil.jpg"
          alt=""
          fill
          priority
          className="object-cover opacity-30"
          sizes="50vw"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-navy-900/50 via-brand-navy-900/70 to-brand-navy-900/95" />
        <Link href="/" className="relative flex items-center gap-3">
          <Image
            src="/logo-sion.jpg"
            alt="Logo Église Sion"
            width={52}
            height={52}
            className="h-12 w-12 rounded-full object-cover"
          />
          <span className="text-lg font-semibold text-white">
            Veilleurs de Sion
          </span>
        </Link>
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-gold-300">
            Église Sion · C.I.M.P
          </p>
          <p className="mt-4 font-display text-3xl font-semibold leading-snug text-white xl:text-4xl">
            {PROMISE.map((word) => (
              <span key={word} className="mr-3 inline-block text-brand-gold-300">
                {word}
              </span>
            ))}
          </p>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-white/70">
            Plateforme administrative de la communauté — espace sécurisé,
            accès réservé aux membres autorisés de l'équipe.
          </p>
        </div>
      </aside>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-10">
        <Link href="/" className="mb-8 flex items-center gap-3 lg:hidden">
          <Image
            src="/logo-sion.jpg"
            alt="Logo Église Sion"
            width={48}
            height={48}
            className="h-12 w-12 rounded-full object-cover"
          />
          <span className="text-lg font-semibold text-ink-900">
            Veilleurs de Sion
          </span>
        </Link>
        {reset === "ok" && (
          <p role="status" className="mb-4 w-full max-w-md rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-center text-sm text-emerald-800 dark:text-emerald-300">
            Mot de passe réinitialisé. Connectez-vous avec votre nouveau mot de passe.
          </p>
        )}
        {erreur === "session" && (
          <p role="status" className="mb-4 rounded-md border border-border bg-muted px-4 py-3 text-sm text-foreground">
            Votre session a expiré ou vos accès ont changé. Veuillez vous reconnecter.
          </p>
        )}
        <LoginForm callbackUrl={callbackUrl} />
        <p className="mt-6 text-sm text-muted-foreground">
          <Link href="/" className="text-brand-navy-700 dark:text-brand-gold-300 underline">
            Retour à l'accueil
          </Link>
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          Espace réservé — accès équipe &amp; administration
        </p>
      </main>
    </div>
  );
}
