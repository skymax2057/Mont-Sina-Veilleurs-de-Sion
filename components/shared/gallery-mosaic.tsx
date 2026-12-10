"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Pause, Play, X } from "lucide-react";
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
};

const SLIDESHOW_MS = 4000;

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
  const closeRef = useRef<HTMLButtonElement>(null);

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

  function selectFilter(cat: string) {
    setFilter(cat);
    setIndex(null);
    setPlaying(true);
  }

  const current = index !== null ? filtered[index] : null;

  return (
    <>
      {/* Filtres par album */}
      <div className="mb-8 flex flex-wrap justify-center gap-2" role="group" aria-label="Filtrer la galerie">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => selectFilter(cat)}
            aria-pressed={filter === cat}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-300",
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

      <div className="grid auto-rows-[220px] grid-cols-2 gap-4 md:grid-cols-4">
        {filtered.map((p, i) => (
          <Reveal key={p.src} delay={(i % 4) * 60} className={p.span}>
            <button
              type="button"
              onClick={() => {
                setIndex(i);
                setPlaying(true);
              }}
              aria-label={`${labels.view} : ${p.alt}`}
              className="group relative h-full w-full overflow-hidden rounded-2xl bg-surface-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500"
            >
              <Image
                src={p.src}
                alt={p.alt}
                fill
                loading="lazy"
                className="object-cover transition-transform duration-700 group-hover:scale-110"
                sizes="(max-width: 768px) 50vw, 25vw"
              />
              {/* Légende : toujours visible au tactile, au survol sur desktop */}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-navy-900/85 via-brand-navy-900/30 to-transparent p-3 pt-8 text-left text-xs font-medium text-white transition-opacity duration-300 pointer-coarse:opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100">
                {p.alt}
              </span>
            </button>
          </Reveal>
        ))}
      </div>

      {current && index !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.alt}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-brand-navy-900/95 p-4 backdrop-blur-sm"
          onClick={close}
        >
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label={labels.close}
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-400"
          >
            <X className="h-5 w-5" aria-hidden />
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
            onClick={(e) => e.stopPropagation()}
            className="absolute right-16 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-400"
          >
            <Download className="h-5 w-5" aria-hidden />
          </a>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              step(-1);
            }}
            aria-label={labels.prev}
            className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-400 sm:left-6"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </button>
          <figure
            className="relative max-h-[85vh] w-full max-w-5xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={current.src}
              alt={current.alt}
              width={1600}
              height={1200}
              className={cn("mx-auto max-h-[78vh] w-auto max-w-full rounded-xl object-contain shadow-2xl")}
              sizes="90vw"
              priority
            />
            <figcaption className="mt-3 flex items-center justify-center gap-3 text-center text-sm text-white/80">
              <span>
                {current.alt}
                <span className="ml-2 text-white/50">
                  {index + 1} / {filtered.length}
                </span>
              </span>
            </figcaption>
          </figure>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              step(1);
            }}
            aria-label={labels.next}
            className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-400 sm:right-6"
          >
            <ChevronRight className="h-5 w-5" aria-hidden />
          </button>

          {/* Contrôle du diaporama */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setPlaying((p) => !p);
            }}
            aria-label={playing ? labels.pause : labels.play}
            aria-pressed={playing}
            title={playing ? labels.pause : labels.play}
            className="absolute bottom-4 left-1/2 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-400"
          >
            {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
          </button>
        </div>
      )}
    </>
  );
}
