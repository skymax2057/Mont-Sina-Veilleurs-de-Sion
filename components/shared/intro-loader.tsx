"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";

const STORAGE_KEY = "vs-intro-seen";
const PROMISE = ["Accueillir.", "Informer.", "Relier.", "Accompagner."];
const FALLBACK_IMAGES = [
  "/images/hero-accueil.jpg",
  "/images/priere-espoir.jpg",
  "/images/evenement-communaute.jpg",
  "/images/annonce-lumiere.jpg",
];

export function IntroLoader() {
  const [phase, setPhase] = useState<"hidden" | "video" | "fallback" | "leaving">("hidden");
  const [fallbackIdx, setFallbackIdx] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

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

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) {
      finish();
      return;
    }

    // Tente la vidéo ; si elle échoue, bascule sur la séquence animée.
    const probe = document.createElement("video");
    probe.preload = "metadata";
    probe.onloadeddata = () => setPhase("video");
    probe.onerror = () => setPhase("fallback");
    probe.src = "/intro.mp4";
    probe.load();
    // Sécurité : ne jamais bloquer le site plus de 12 s.
    const safety = window.setTimeout(() => {
      setPhase((p) => (p === "hidden" ? "fallback" : p));
    }, 12000);
    return () => window.clearTimeout(safety);
  }, [finish]);

  // Séquence fallback : crossfade des images + les 4 mots de la promesse
  useEffect(() => {
    if (phase !== "fallback") return;
    const total = FALLBACK_IMAGES.length * 2400;
    const t = window.setTimeout(finish, total);
    const iv = window.setInterval(() => {
      setFallbackIdx((i) => (i + 1) % FALLBACK_IMAGES.length);
    }, 2400);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(iv);
    };
  }, [phase, finish]);

  if (phase === "hidden") return null;

  return (
    <div
      className={`fixed inset-0 z-[100] bg-brand-navy-900 transition-opacity duration-700 ${
        phase === "leaving" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      role="dialog"
      aria-label="Introduction Veilleurs de Sion"
    >
      {phase === "video" && (
        <video
          ref={videoRef}
          src="/intro.mp4"
          poster="/intro-poster.jpg"
          className="absolute inset-0 h-full w-full object-cover"
          autoPlay
          muted
          playsInline
          onEnded={finish}
        />
      )}

      {phase === "fallback" && (
        <div className="absolute inset-0">
          {FALLBACK_IMAGES.map((src, i) => (
            <Image
              key={src}
              src={src}
              alt=""
              fill
              priority={i === 0}
              className={`object-cover transition-opacity duration-1000 ${
                i === fallbackIdx % FALLBACK_IMAGES.length ? "opacity-30" : "opacity-0"
              }`}
              sizes="100vw"
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-b from-brand-navy-900/60 via-brand-navy-900/40 to-brand-navy-900/90" />
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <p className="intro-word text-xs font-semibold uppercase tracking-[0.3em] text-brand-gold-300" style={{ animationDelay: "0.2s" }}>
              Église Mont-Sinaï · C.I.M.P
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
        </div>
      )}

      <button
        type="button"
        onClick={finish}
        className="absolute bottom-6 right-6 rounded-full border border-white/25 bg-white/5 px-5 py-2 text-xs font-medium uppercase tracking-widest text-white/80 backdrop-blur transition-colors hover:bg-white/15 hover:text-white"
      >
        Passer
      </button>
    </div>
  );
}
