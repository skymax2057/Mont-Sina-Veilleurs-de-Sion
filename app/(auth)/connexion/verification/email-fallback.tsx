"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  requestEmailFallbackAction,
  verifyEmailFallbackAction,
  type EmailCodeState,
  type TotpState,
} from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialSendState: EmailCodeState = {};
const initialVerifyState: TotpState = {};

/**
 * Porte de secours sur la page de vérification TOTP : permet de recevoir
 * un code à 6 chiffres par email quand l'application d'authentification
 * n'est pas accessible.
 */
export function EmailFallback({ callbackUrl, email }: { callbackUrl: string; email: string }) {
  const [open, setOpen] = useState(false);
  const [sendState, sendAction, sendPending] = useActionState(
    requestEmailFallbackAction,
    initialSendState
  );
  const [state, formAction, pending] = useActionState(
    verifyEmailFallbackAction,
    initialVerifyState
  );
  const autoSent = useRef(false);

  // Dès qu'on ouvre la porte de secours, le code part automatiquement.
  useEffect(() => {
    if (!open || autoSent.current || sendState.sent) return;
    autoSent.current = true;
    sendAction(new FormData());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full text-center text-xs text-ink-secondary underline hover:text-brand-navy-900"
      >
        Pas d'accès à votre application ? Recevoir un code par email
      </button>
    );
  }

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-surface-50 p-4">
      <p className="text-sm text-ink-secondary">
        {sendState.sent
          ? `Un code à 6 chiffres a été envoyé à ${sendState.email}. Il est valable 10 minutes.`
          : `Un code à 6 chiffres sera envoyé à ${email} à la place du code de l'application. Vérifiez aussi vos spams.`}
      </p>
      {sendState.error && (
        <p className="text-sm text-danger" role="alert">{sendState.error}</p>
      )}
      <form action={sendAction}>
        <Button type="submit" variant="outline" className="w-full" disabled={sendPending}>
          {sendPending
            ? "Envoi…"
            : sendState.sent
              ? "Renvoyer le code"
              : "Recevoir mon code par email"}
        </Button>
      </form>
      <form action={formAction} className="space-y-3 border-t border-slate-200 pt-4">
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <div className="space-y-1.5">
          <Label htmlFor="fallback-code">Code reçu par email</Label>
          <Input
            id="fallback-code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            className="text-center text-xl tracking-[0.4em]"
            placeholder="••••••"
          />
        </div>
        {state.error && (
          <p className="text-sm text-danger" role="alert">{state.error}</p>
        )}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Vérification…" : "Vérifier"}
        </Button>
      </form>
    </div>
  );
}
