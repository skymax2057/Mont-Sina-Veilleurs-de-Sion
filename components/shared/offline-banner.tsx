"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/** Bandeau « hors ligne » affiché quand la connexion est perdue. */
export function OfflineBanner({ label }: { label: string }) {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    setOnline(navigator.onLine);
    const goOffline = () => setOnline(false);
    const goOnline = () => setOnline(true);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  if (online) return null;

  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 border-b border-brand-gold-400/40 bg-brand-gold-500/15 px-4 py-2 text-center text-xs font-semibold text-brand-gold-200"
    >
      <WifiOff className="size-3.5 shrink-0" aria-hidden />
      {label}
    </div>
  );
}
