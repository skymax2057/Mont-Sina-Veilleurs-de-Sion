"use client";

import { useEffect, useState } from "react";
import { Download, Smartphone, X } from "lucide-react";

const DISMISS_KEY = "vs-install-dismissed";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type InstallPromptProps = {
  install: string;
  description: string;
  action: string;
  dismiss: string;
};

/** Invite « Ajouter à l'écran d'accueil » : n'apparaît que si le navigateur propose l'installation PWA. */
export function InstallPrompt({ install, description, action, dismiss }: InstallPromptProps) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if (window.localStorage.getItem(DISMISS_KEY) === "1") return;
    if (window.matchMedia("(display-mode: standalone)").matches) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setHidden(false);
    };
    const onInstalled = () => setHidden(true);

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (hidden || !deferred) return null;

  async function handleInstall() {
    await deferred!.prompt();
    const { outcome } = await deferred!.userChoice;
    if (outcome === "accepted") setHidden(true);
    setDeferred(null);
  }

  function handleDismiss() {
    window.localStorage.setItem(DISMISS_KEY, "1");
    setHidden(true);
  }

  return (
    <div
      role="dialog"
      aria-label={install}
      className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-sm rounded-2xl border border-white/15 bg-brand-navy-900/95 p-4 text-white shadow-premium-lg backdrop-blur-md sm:right-auto"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-gold-500/15 text-brand-gold-300">
          <Smartphone className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{install}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-white/65">{description}</p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={handleInstall}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-gold-500 px-4 py-2 text-xs font-bold text-brand-navy-900 transition-transform duration-200 hover:scale-[1.03] active:scale-95"
            >
              <Download className="size-3.5" aria-hidden />
              {action}
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label={dismiss}
              className="rounded-full px-3 py-2 text-xs font-semibold text-white/60 transition-colors hover:text-white"
            >
              {dismiss}
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={dismiss}
          className="rounded-full p-1 text-white/50 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
