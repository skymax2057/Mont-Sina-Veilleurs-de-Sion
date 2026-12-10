"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="relative flex min-h-[70vh] flex-col items-center justify-center bg-brand-navy-900 px-4 text-center">
      <div className="space-y-6">
        <p className="font-display text-7xl font-semibold text-brand-gold-300">Oups</p>
        <h1 className="text-2xl font-semibold text-white">
          Un imprévu s'est produit
        </h1>
        <p className="mx-auto max-w-md text-sm text-white/70">
          Nos équipes ont été informées. Réessayez — et si le problème persiste,
          écrivez-nous, nous serons ravis de vous aider.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={reset}
            className="rounded-lg bg-brand-gold-500 px-5 py-2.5 text-sm font-semibold text-ink-900 transition hover:bg-brand-gold-300"
          >
            Réessayer
          </button>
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
