/** Lien d'évitement : permet d'aller directement au contenu (clavier / lecteurs d'écran). */
export function SkipLink({ label, targetId = "contenu" }: { label: string; targetId?: string }) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-xl focus:bg-brand-gold-400 focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-brand-navy-900 focus:shadow-premium"
    >
      {label}
    </a>
  );
}
