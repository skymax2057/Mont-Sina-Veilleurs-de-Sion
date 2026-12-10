/** Filet doré ornemental : ligne — losange — ligne, pour séparer les sections. */
export function Ornament({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`flex items-center justify-center gap-3 ${className}`}>
      <span className="h-px w-16 bg-gradient-to-r from-transparent to-brand-gold-500/70 sm:w-24" />
      <span className="block h-2 w-2 rotate-45 bg-brand-gold-500" />
      <span className="h-px w-16 bg-gradient-to-l from-transparent to-brand-gold-500/70 sm:w-24" />
    </div>
  );
}
