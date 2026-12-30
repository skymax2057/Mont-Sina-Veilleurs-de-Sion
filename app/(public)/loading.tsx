/**
 * Skeleton de navigation : affiché instantanément pendant que le
 * serveur rend la page (les routes publiques sont dynamiques).
 * Donne un retour visuel immédiat au clic — fini les pages
 * « qui ne viennent jamais ».
 */
export default function PublicLoading() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Chargement">
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-gradient grain">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="h-4 w-40 rounded-full bg-white/15" />
          <div className="mt-6 h-12 w-3/4 max-w-xl rounded-2xl bg-white/15 sm:h-16" />
          <div className="mt-4 h-12 w-1/2 max-w-md rounded-2xl bg-white/10 sm:h-16" />
          <div className="mt-6 h-5 w-full max-w-2xl rounded-full bg-white/10" />
          <div className="mt-2 h-5 w-2/3 max-w-xl rounded-full bg-white/10" />
          <div className="mt-8 flex gap-3">
            <div className="h-12 w-44 rounded-full bg-brand-gold-500/40" />
            <div className="h-12 w-44 rounded-full bg-white/15" />
          </div>
        </div>
      </section>

      {/* Grille de cartes */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="h-8 w-64 rounded-xl bg-surface-muted" />
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="overflow-hidden rounded-[1.75rem] border border-border bg-surface"
            >
              <div className="aspect-[16/9] bg-surface-muted" />
              <div className="space-y-3 p-6">
                <div className="h-5 w-24 rounded-full bg-surface-muted" />
                <div className="h-6 w-full rounded-lg bg-surface-muted" />
                <div className="h-6 w-2/3 rounded-lg bg-surface-muted" />
                <div className="h-4 w-full rounded-full bg-surface-muted" />
                <div className="h-4 w-4/5 rounded-full bg-surface-muted" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
