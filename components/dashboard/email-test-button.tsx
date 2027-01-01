"use client";

import { useState } from "react";
import { MailCheck, MailWarning } from "lucide-react";
import { Button } from "@/components/ui/button";

type Status = {
  configured: boolean;
  host: string | null;
  port: number;
  secure: boolean;
  userSet: boolean;
  passSet: boolean;
  from: string | null;
};

type TestResult =
  | { ok: true; config: Status }
  | { ok: false; error: string; config?: Status };

/** Bouton « Tester l'envoi d'email » — affiche la config SMTP et l'erreur réelle. */
export function EmailTestButton() {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);

  async function run() {
    setPending(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/email-test", { method: "POST" });
      setResult((await res.json()) as TestResult);
    } catch {
      setResult({ ok: false, error: "Erreur réseau — réessayez." });
    } finally {
      setPending(false);
    }
  }

  const cfg = result?.config;

  return (
    <div className="space-y-3">
      <Button type="button" variant="outline" onClick={run} disabled={pending}>
        <MailCheck className="size-4" aria-hidden />
        {pending ? "Envoi du test…" : "Tester l'envoi d'email"}
      </Button>
      {result && (
        <div
          className={
            result.ok
              ? "rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-800 dark:text-emerald-300"
              : "rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger"
          }
          role="status"
        >
          {result.ok ? (
            <p className="flex items-start gap-2">
              <MailCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
              Email de test envoyé à votre adresse — vérifiez la boîte de réception
              <strong> et les spams</strong>.
            </p>
          ) : (
            <p className="flex items-start gap-2">
              <MailWarning className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                Échec : <code className="break-all">{result.error}</code>
              </span>
            </p>
          )}
          {cfg && (
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs opacity-80 sm:grid-cols-3">
              <div><dt className="inline font-semibold">SMTP :</dt> <dd className="inline">{cfg.configured ? "configuré" : "absent"}</dd></div>
              <div><dt className="inline font-semibold">Hôte :</dt> <dd className="inline">{cfg.host ?? "—"}:{cfg.port}</dd></div>
              <div><dt className="inline font-semibold">User/Pass :</dt> <dd className="inline">{cfg.userSet && cfg.passSet ? "renseignés" : "manquant(s)"}</dd></div>
              <div><dt className="inline font-semibold">From :</dt> <dd className="inline break-all">{cfg.from ?? "—"}</dd></div>
            </dl>
          )}
        </div>
      )}
    </div>
  );
}
