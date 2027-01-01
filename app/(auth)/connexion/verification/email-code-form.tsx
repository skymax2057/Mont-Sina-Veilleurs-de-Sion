"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  requestEmailCodeAction,
  verifyEmailCodeAction,
  type EmailCodeState,
  type TotpState,
} from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialSendState: EmailCodeState = {};
const initialVerifyState: TotpState = {};

export function EmailCodeForm({ callbackUrl, email }: { callbackUrl: string; email: string }) {
  const [sendState, sendAction, sendPending] = useActionState(
    requestEmailCodeAction,
    initialSendState
  );
  const [state, formAction, pending] = useActionState(
    verifyEmailCodeAction,
    initialVerifyState
  );
  const autoSent = useRef(false);

  // Le code part automatiquement à l'arrivée sur la page — l'utilisateur
  // n'a pas à deviner qu'il doit d'abord cliquer « Recevoir ».
  useEffect(() => {
    if (autoSent.current || sendState.sent) return;
    autoSent.current = true;
    sendAction(new FormData());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-sm text-ink-secondary">
          {sendState.sent
            ? `Un code à 6 chiffres a été envoyé à ${sendState.email}. Il est valable 10 minutes.`
            : `Le code sera envoyé à ${email}. Pensez à vérifier vos courriers indésirables (spam) s'il n'arrive pas.`}
        </p>
        {sendState.error && (
          <p className="text-sm text-danger" role="alert">{sendState.error}</p>
        )}
        <form action={sendAction}>
          <Button type="submit" variant="outline" className="w-full" disabled={sendPending}>
            {sendPending
              ? "Envoi…"
              : sendState.sent || sendPending
              ? "Renvoyer le code par email"
              : "Recevoir mon code par email"}
          </Button>
        </form>
      </div>

      <form action={formAction} className="space-y-4 border-t border-slate-200 pt-4">
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <div className="space-y-1.5">
          <Label htmlFor="email-code">Code reçu par email</Label>
          <Input
            id="email-code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            className="text-center text-2xl tracking-[0.5em]"
            placeholder="••••••"
            autoFocus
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
