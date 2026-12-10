"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const SLIDES = [
  "/images/hero-accueil.jpg",
  "/images/evenement-communaute.jpg",
  "/images/priere-espoir.jpg",
  "/images/annonce-lumiere.jpg",
];
const SLIDE_MS = 7000;

/**
 * Fond animé du hero d'accueil : diaporama lent avec zoom Ken Burns
 * et léger parallaxe à la souris. Respecte prefers-reduced-motion
 * (image fixe) et se dégrade proprement sans JS.
 */
export function HeroBackdrop({ className }: { className?: string }) {
  const [idx, setIdx] = useState(0);
  const [reduced, setReduced] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (reduced) return;
    const iv = window.setInterval(
      () => setIdx((i) => (i + 1) % SLIDES.length),
      SLIDE_MS
    );
    return () => window.clearInterval(iv);
  }, [reduced]);

  // Parallaxe douce : la couche d'images translate de quelques pixels.
  function onMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = wrapRef.current;
    if (!el || reduced) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty("--px", `${x * 14}px`);
    el.style.setProperty("--py", `${y * 10}px`);
  }

  return (
    <div
      ref={wrapRef}
      onMouseMove={onMouseMove}
      aria-hidden
      className={cn("absolute inset-0 overflow-hidden", className)}
      style={{ transform: "translate3d(var(--px, 0px), var(--py, 0px), 0)", transition: "transform 0.6s ease-out" }}
    >
      {SLIDES.map((src, i) => (
        <div
          key={src}
          className={cn(
            "absolute inset-0 transition-opacity duration-[2000ms] ease-out",
            i === idx || (reduced && i === 0) ? "opacity-100" : "opacity-0"
          )}
        >
          <Image
            src={src}
            alt=""
            fill
            priority={i === 0}
            className={cn(
              "object-cover",
              !reduced && "animate-[kenburns-slow_14s_ease-out_forwards]"
            )}
            sizes="100vw"
          />
        </div>
      ))}
    </div>
  );
}
