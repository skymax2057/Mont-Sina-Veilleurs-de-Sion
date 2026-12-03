import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Fuseau d'affichage du site : les événements ont lieu au Bénin (UTC+1,
// pas d'heure d'été). Épinglé explicitement pour que le rendu serveur et
// client soient strictement identiques (hydratation).
const SITE_TIMEZONE = "Africa/Porto-Novo";

const MOIS_FR = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

type DateParts = { day: string; month: string; year: string; hour?: string; minute?: string };

// Les champs sont extraits via "en-US" (formatToParts stable entre Node et
// les navigateurs) puis recomposés en français — les littéraux ICU de
// "fr-FR" diffèrent entre serveurs et clients et cassent l'hydratation.
function dateParts(date: Date, withTime: boolean): DateParts {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: SITE_TIMEZONE,
    day: "numeric",
    month: "numeric",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
  });
  const p: Record<string, string> = {};
  for (const part of dtf.formatToParts(date)) p[part.type] = part.value;
  const hour = p.hour === "24" ? "00" : p.hour;
  return {
    day: p.day,
    month: p.month,
    year: p.year,
    ...(withTime ? { hour, minute: p.minute } : {}),
  };
}

function compose(p: DateParts, withTime: boolean): string {
  const base = `${Number(p.day)} ${MOIS_FR[Number(p.month) - 1]} ${p.year}`;
  return withTime ? `${base} à ${p.hour}:${p.minute}` : base;
}

export function formatDateFR(date: Date | string | null | undefined): string {
  if (!date) return "—";
  return compose(dateParts(new Date(date), false), false);
}

export function formatDateTimeFR(date: Date | string | null | undefined): string {
  if (!date) return "—";
  return compose(dateParts(new Date(date), true), true);
}
