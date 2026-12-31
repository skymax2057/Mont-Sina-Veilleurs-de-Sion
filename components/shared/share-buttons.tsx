"use client";

import { useEffect, useState } from "react";
import { Check, Link2, MessageCircle, Share2 } from "lucide-react";

type Labels = {
  share: string;
  copy: string;
  copied: string;
  whatsapp: string;
};

/**
 * Partage d'un contenu public : copie du lien, WhatsApp et
 * partage natif (Web Share API quand disponible).
 */
export function ShareButtons({
  url,
  title,
  text,
  labels,
}: {
  url: string;
  title: string;
  text?: string;
  labels: Labels;
}) {
  const [copied, setCopied] = useState(false);
  const [canNative, setCanNative] = useState(false);

  // Détection côté client uniquement (navigator indisponible au SSR).
  useEffect(() => {
    setCanNative(typeof navigator.share === "function");
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard indisponible (contexte non sécurisé) : on ignore
    }
  }

  const waText = encodeURIComponent(`${title}${text ? ` — ${text}` : ""} ${url}`);

  const btn =
    "inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-ink-900 transition-all hover:-translate-y-0.5 hover:border-brand-gold-500/50 hover:text-brand-navy-700 dark:hover:text-brand-gold-300";

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-secondary">
        {labels.share}
      </span>
      <button type="button" onClick={copy} className={btn}>
        {copied ? (
          <Check className="size-4 text-success" aria-hidden />
        ) : (
          <Link2 className="size-4" aria-hidden />
        )}
        {copied ? labels.copied : labels.copy}
      </button>
      <a
        href={`https://wa.me/?text=${waText}`}
        target="_blank"
        rel="noopener noreferrer"
        className={btn}
      >
        <MessageCircle className="size-4" aria-hidden />
        {labels.whatsapp}
      </a>
      {canNative && (
        <button
          type="button"
          onClick={() => navigator.share({ title, text, url }).catch(() => {})}
          className={btn}
        >
          <Share2 className="size-4" aria-hidden />
          {labels.share}
        </button>
      )}
    </div>
  );
}
