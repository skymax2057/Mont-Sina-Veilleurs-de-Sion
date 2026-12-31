"use client";

import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ListenButtonProps = {
  /** Texte lu à voix haute */
  text: string;
  /** Locale BCP-47, ex. "fr-FR" */
  locale?: string;
  label: string;
  stopLabel: string;
  className?: string;
};

/** Bouton « Écouter » : lit un texte à voix haute via Web Speech API (gratuit, sans serveur). */
export function ListenButton({
  text,
  locale = "fr-FR",
  label,
  stopLabel,
  className,
}: ListenButtonProps) {
  const [mounted, setMounted] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => setMounted(true), []);

  // Stoppe la lecture si le composant est démonté.
  useEffect(
    () => () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    },
    []
  );

  // Sécurité : certains navigateurs coupent la synthèse après ~15 s → on relance.
  useEffect(() => {
    if (!speaking) return;
    const iv = window.setInterval(() => {
      if (window.speechSynthesis.speaking) window.speechSynthesis.resume();
    }, 10000);
    return () => window.clearInterval(iv);
  }, [speaking]);

  if (!mounted || typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }

  function toggle() {
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale;
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={speaking}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-400",
        className
      )}
    >
      <Volume2
        className={cn("size-4 text-brand-gold-300", speaking && "animate-pulse")}
        aria-hidden
      />
      {speaking ? stopLabel : label}
    </button>
  );
}
