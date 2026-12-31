"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Download, Pause, Play, X, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/shared/reveal";

export type GalleryPhoto = {
  src: string;
  alt: string;
  span: string;
  category: string;
};

export type GalleryLabels = {
  filters: Record<string, string>;
  slideshow: string;
  pause: string;
  play: string;
  download: string;
  close: string;
  prev: string;
  next: string;
  view: string;
  zoomIn: string;
  zoomOut: string;
};

const SLIDESHOW_MS = 6500;

export function GalleryMosaic({
  photos,
  labels,
}: {
  photos: GalleryPhoto[];
  labels: GalleryLabels;
}) {
  const [filter, setFilter] = useState<string>("tous");
  const [index, setIndex] = useState<number | null>(null);
  const [playing, setPlaying] = useState(true);
  const [zoomed, setZoomed] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);

  const filtered =
    filter === "tous" ? photos : photos.filter((p) => p.category === filter);

  const categories = ["tous", ...Array.from(new Set(photos.map((p) => p.category)))];

  const close = useCallback(() => setIndex(null), []);
  const step = useCallback(
    (dir: 1 | -1) =>
      setIndex((i) =>
        i === null ? i : (i + dir + filtered.length) % filtered.length
      ),
    [filtered.length]
  );

  // Diaporama : avance automatique toutes les SLIDESHOW_MS.
  useEffect(() => {
    if (index === null || !playing) return;
    const iv = window.setInterval(() => step(1), SLIDESHOW_MS);
    return () => window.clearInterval(iv);
  }, [index, playing, step]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === " " && e.target === document.body) {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [index, close, step]);

  // Zoom réinitialisé à chaque changement de photo.
  useEffect(() => {
    setZoomed(false);
  }, [index]);

  // Précharge les photos précédente/suivante pour une navigation fluide.
  useEffect(() => {
    if (index === null) return;
    const n = filtered.length;
    for (const dir of [-1, 1]) {
      const src = filtered[(index + dir + n) % n]?.src;
      if (src) {
        const img = new window.Image();
        img.src = src;
      }
    }
  }, [index, filtered]);

  function selectFilter(cat: string) {
    setFilter(cat);
    setIndex(null);
    setPlaying(false);
  }

  const current = index !== null ? filtered[index] : null;

  return (
    <>
      {/* Filtres par album — barre flottante collante */}
      <div
        className="sticky top-[5.5rem] z-30 mb-8 flex flex-wrap justify-center gap-2 rounded-full border border-border/70 bg-surface-subtle/85 px-3 py-2 shadow-[0_8px_30px_-12px_rgba(7,27,74,0.25)] backdrop-blur-xl"
        role="group"
        aria-label="Filtrer la galerie"
      >
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => selectFilter(cat)}
            aria-pressed={filter === cat}
            className={cn(
              "rounded-full border px-4 py-2.5 text-sm font-semibold transition-all duration-300",
              filter === cat
                ? "border-brand-gold-500 bg-brand-gold-500 text-brand-navy-900 shadow-glow-gold"
                : "border-border bg-surface text-ink-secondary hover:border-brand-gold-500/50 hover:text-ink-900"
            )}
          >
            {labels.filters[cat] ?? cat}
            <span className="ml-1.5 text-xs opacity-70">
              {cat === "tous" ? photos.length : photos.filter((p) => p.category === cat).length}
            </span>
          </button>
        ))}
      </div>

      <div className="grid auto-rows-[210px] grid-cols-2 gap-4 md:grid-cols-4 md:auto-rows-[240px] lg:gap-5">
        {filtered.map((p, i) => (
          <Reveal key={p.src} delay={(i % 4) * 60} className={p.span}>
            <button
              type="button"
              onClick={() => {
                setIndex(i);
                setPlaying(false);
              }}
              aria-label={`${labels.view} : ${p.alt}`}
              className="group relative h-full w-full overflow-hidden rounded-[1.25rem] bg-surface-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500"
            >
              <Image
                src={p.src}
                alt={p.alt}
                fill
                loading="lazy"
                className="object-cover transition-transform duration-700 group-hover:scale-110"
                sizes="(max-width: 768px) 50vw, 25vw"
              />
              {/* Badge catégorie */}
              <span className="absolute left-3 top-3 rounded-full bg-brand-navy-900/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-sm transition-opacity duration-300 pointer-coarse:opacity-100 md:opacity-0 md:group-hover:opacity-100">
                {labels.filters[p.category] ?? p.category}
              </span>
              {/* Légende : toujours visible au tactile, au survol sur desktop */}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-navy-900/85 via-brand-navy-900/30 to-transparent p-3 pt-8 text-left text-xs font-medium text-white transition-opacity duration-300 pointer-coarse:opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100">
                {p.alt}
              </span>
            </button>
          </Reveal>
        ))}
      </div>

      {/* Lightbox en portal : un ancêtre transformé (animation de page)
          casse position:fixed — le portal garantit le viewport. */}
      {current &&
        index !== null &&
        createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.alt}
          className="fixed inset-0 z-[90] flex flex-col bg-brand-navy-900/95 backdrop-blur-md"
          onClick={close}
          onTouchStart={(e) => {
            touchX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = (e.changedTouches[0]?.clientX ?? touchX.current) - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) < 50) return;
            step(dx < 0 ? 1 : -1);
          }}
        >
          {/* Barre supérieure : compteur + catégorie + actions */}
          <div
            className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-white/80">
                {index + 1} / {filtered.length}
              </span>
              <span className="hidden rounded-full border border-brand-gold-400/30 bg-brand-gold-500/15 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-brand-gold-300 sm:inline-flex">
                {labels.filters[current.category] ?? current.category}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? labels.zoomOut : labels.zoomIn}
                aria-pressed={zoomed}
                title={zoomed ? labels.zoomOut : labels.zoomIn}
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-400",
                  zoomed
                    ? "border-brand-gold-400/60 bg-brand-gold-500/25 text-brand-gold-300"
                    : "border-white/20 bg-white/10 text-white hover:bg-white/20"
                )}
              >
                {zoomed ? (
                  <ZoomOut className="h-5 w-5" aria-hidden />
                ) : (
                  <ZoomIn className="h-5 w-5" aria-hidden />
                )}
              </button>
              <a
                href={current.src}
                download={`${current.alt
                  .toLowerCase()
                  .normalize("NFD")
                  .replace(/[̀-ͯ]/g, "")
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-|-$/g, "") || "photo"}.jpg`}
                aria-label={labels.download}
                title={labels.download}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-400"
              >
                <Download className="h-5 w-5" aria-hidden />
              </a>
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                aria-label={labels.close}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-400"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
          </div>

          {/* Progression du diaporama (visible uniquement en lecture) */}
          {playing && (
            <div className="px-4 sm:px-6" onClick={(e) => e.stopPropagation()}>
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  key={index}
                  className="animate-slide-progress h-full w-full origin-left bg-brand-gold-400"
                  style={{ animationDuration: `${SLIDESHOW_MS}ms` }}
                />
              </div>
            </div>
          )}

          {/* Scène : image + flèches + légende incrustée */}
          <div
            className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-2 sm:px-16"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label={labels.prev}
              className="absolute left-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-brand-navy-900/60 text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-400 sm:left-5"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </button>
            <figure
              key={current.src}
              onClick={() => setZoomed((z) => !z)}
              className={cn(
                "relative animate-fade-in",
                zoomed
                  ? "max-h-[calc(100dvh-260px)] max-w-full cursor-zoom-out overflow-auto rounded-2xl"
                  : "cursor-zoom-in"
              )}
            >
              <Image
                src={current.src}
                alt={current.alt}
                width={1600}
                height={1200}
                className={cn(
                  "mx-auto",
                  zoomed
                    ? "block h-auto w-auto max-w-none"
                    : "max-h-[calc(100dvh-230px)] w-auto max-w-full rounded-2xl object-contain shadow-2xl ring-1 ring-white/10"
                )}
                sizes="90vw"
                priority
              />
              {!zoomed && (
                <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 rounded-b-2xl bg-gradient-to-t from-brand-navy-900/90 via-brand-navy-900/40 to-transparent px-4 pb-3 pt-10 text-center text-sm font-medium text-white">
                  {current.alt}
                </figcaption>
              )}
            </figure>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label={labels.next}
              className="absolute right-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-brand-navy-900/60 text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-400 sm:right-5"
            >
              <ChevronRight className="h-5 w-5" aria-hidden />
            </button>
          </div>

          {/* Barre inférieure : diaporama + filmstrip */}
          <div
            className="flex items-center gap-3 px-4 pb-4 pt-2 sm:px-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? labels.pause : labels.play}
              aria-pressed={playing}
              title={playing ? labels.pause : labels.play}
              className={cn(
                "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-400",
                playing
                  ? "border-brand-gold-400/60 bg-brand-gold-500/20 text-brand-gold-300"
                  : "border-white/20 bg-white/10 text-white hover:bg-white/20"
              )}
            >
              {playing ? (
                <Pause className="h-4 w-4" aria-hidden />
              ) : (
                <Play className="h-4 w-4" aria-hidden />
              )}
            </button>
            <div
              className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-1"
              role="listbox"
              aria-label={labels.slideshow}
            >
              {filtered.map((p, i) => (
                <button
                  key={p.src}
                  type="button"
                  role="option"
                  aria-selected={i === index}
                  aria-label={p.alt}
                  onClick={() => {
                    setIndex(i);
                  }}
                  className={cn(
                    "relative h-14 w-20 shrink-0 overflow-hidden rounded-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-400",
                    i === index
                      ? "ring-2 ring-brand-gold-400"
                      : "opacity-60 hover:opacity-100"
                  )}
                >
                  <Image
                    src={p.src}
                    alt=""
                    fill
                    loading="lazy"
                    className="object-cover"
                    sizes="80px"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>,
        document.body
        )}
    </>
  );
}
