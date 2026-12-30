"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";

const STORAGE_KEY = "vs-intro-seen";
const SLIDE_MS = 2200;
// ~9 s au total (4 images × 2,2 s) — assez pour l'effet de marque
// sans bloquer la navigation, surtout sur mobile.
const IMAGES = [
  "/images/intro/intro-01.jpeg",
  "/images/intro/intro-03.jpeg",
  "/images/intro/intro-05.jpeg",
  "/images/intro/intro-07.jpeg",
];
const PROMISE = ["Accueillir.", "Informer.", "Relier.", "Accompagner."];

export function IntroLoader() {
  const [phase, setPhase] = useState<"hidden" | "playing" | "leaving">("hidden");
  const [idx, setIdx] = useState(0);

  const finish = useCallback(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {}
    setPhase("leaving");
    window.setTimeout(() => setPhase("hidden"), 900);
  }, []);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch {}
    if (seen) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    setPhase("playing");
  }, [finish]);

  // Échap pour passer l'intro (accessibilité clavier).
  useEffect(() => {
    if (phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, finish]);

  // Défilement des images : une image toutes les SLIDE_MS, puis sortie.
  useEffect(() => {
    if (phase !== "playing") return;
    const iv = window.setInterval(() => {
      setIdx((i) => (i + 1) % IMAGES.length);
    }, SLIDE_MS);
    const done = window.setTimeout(finish, IMAGES.length * SLIDE_MS);
    return () => {
      window.clearInterval(iv);
      window.clearTimeout(done);
    };
  }, [phase, finish]);

  if (phase === "hidden") return null;

  return (
    <div
      className={`fixed inset-0 z-[100] overflow-hidden bg-brand-navy-900 transition-opacity duration-700 ${
        phase === "leaving" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      role="dialog"
      aria-label="Introduction Veilleurs de Sion"
    >
      {IMAGES.map((src, i) => (
        <div
          key={src}
          className={`absolute inset-0 transition-opacity duration-1000 ${
            i === idx ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="intro-zoom absolute inset-0">
            <Image
              src={src}
              alt=""
              fill
              priority={i === 0}
              className="object-contain"
              sizes="100vw"
            />
          </div>
        </div>
      ))}
      <div className="absolute inset-0 bg-gradient-to-b from-brand-navy-900/60 via-brand-navy-900/40 to-brand-navy-900/90" />
      <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        <p className="intro-word text-xs font-semibold uppercase tracking-[0.3em] text-brand-gold-300" style={{ animationDelay: "0.2s" }}>
          Église Sion · C.I.M.P
        </p>
        <h1 className="mt-6 font-display text-4xl font-semibold text-white sm:text-6xl">
          {PROMISE.map((word, i) => (
            <span
              key={word}
              className="intro-word mr-3 inline-block text-brand-gold-300 sm:mr-5"
              style={{ animationDelay: `${0.5 + i * 0.45}s` }}
            >
              {word}
            </span>
          ))}
        </h1>
      </div>

      {/* Zone cliquable plein écran : un clic n'importe où passe l'intro.
          Placée sous le bouton visible « Passer » (ordre du DOM). */}
      <button
        type="button"
        aria-label="Passer l'introduction et aller au site"
        onClick={finish}
        className="absolute inset-0 cursor-pointer"
        tabIndex={-1}
      />
      <button
        type="button"
        onClick={finish}
        aria-label="Passer l'introduction et aller au site"
        className="absolute bottom-8 left-1/2 z-10 -translate-x-1/2 rounded-full border border-white/30 bg-white/10 px-7 py-3 text-sm font-semibold tracking-wide text-white backdrop-blur transition-all duration-300 hover:bg-white/20 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-400"
      >
        Passer →
      </button>
    </div>
  );
}
