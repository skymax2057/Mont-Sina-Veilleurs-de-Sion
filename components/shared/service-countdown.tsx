"use client";

import { useEffect, useState } from "react";
import { CalendarClock } from "lucide-react";
import { cn } from "@/lib/utils";

/** Culte : [jour JS (0=dimanche), heure, minute, libellé heure] */
const SERVICES = [
  { day: 0, hour: 8, minute: 30, time: "8h30" },
  { day: 3, hour: 18, minute: 30, time: "18h30" },
] as const;

function nextService(now: Date) {
  const candidates = SERVICES.map((s) => {
    const d = new Date(now);
    d.setHours(s.hour, s.minute, 0, 0);
    const delta = (s.day - d.getDay() + 7) % 7;
    d.setDate(d.getDate() + delta);
    if (d <= now) d.setDate(d.getDate() + 7);
    return { ...s, date: d };
  });
  return candidates.reduce((a, b) => (a.date <= b.date ? a : b));
}

/**
 * Compte à rebours du prochain culte (dimanche 8h30 / mercredi 18h30, heure locale).
 * Le décompte n'apparaît qu'après hydratation pour éviter tout décalage SSR.
 */
export function ServiceCountdown({
  label,
  locale,
  className,
}: {
  label: string;
  /** "fr" ou "en" */
  locale: string;
  className?: string;
}) {
  const [mounted, setMounted] = useState(false);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setMounted(true);
    setNow(new Date());
    const iv = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(iv);
  }, []);

  const service = now ? nextService(now) : null;

  let relative = "";
  if (service && now) {
    const diffMs = service.date.getTime() - now.getTime();
    const rtf = new Intl.RelativeTimeFormat(locale === "en" ? "en" : "fr", {
      numeric: "auto",
    });
    const minutes = Math.round(diffMs / 60000);
    if (minutes >= 24 * 60) {
      relative = rtf.format(-Math.floor(minutes / (24 * 60)), "day");
    } else if (minutes >= 60) {
      relative = rtf.format(-Math.floor(minutes / 60), "hour");
    } else {
      relative = rtf.format(-Math.max(minutes, 1), "minute");
    }
  }

  const dayName = service
    ? new Intl.DateTimeFormat(locale === "en" ? "en" : "fr", { weekday: "long" }).format(
        service.date
      )
    : null;

  return (
    <span className={cn("inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1", className)}>
      <CalendarClock className="size-4 shrink-0 text-brand-gold-400" aria-hidden />
      <span className="font-semibold text-white/90">{label}</span>
      <span className="text-white/70">
        {dayName
          ? `${dayName} · ${service!.time}`
          : "Dimanche · 8h30 — Mercredi · 18h30"}
      </span>
      {mounted && relative && (
        <span className="rounded-full border border-brand-gold-400/40 bg-brand-gold-400/10 px-2.5 py-0.5 text-xs font-semibold text-brand-gold-300">
          {relative}
        </span>
      )}
    </span>
  );
}
