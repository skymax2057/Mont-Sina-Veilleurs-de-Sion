"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  requestSetupEmailCodeAction,
  confirmEmailSetupAction,
  type EmailSetupState,
  type SetupState,
} from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialSendState: EmailSetupState = {};
const initialConfirmState: SetupState = {};

export function EmailSetupForm({ callbackUrl }: { callbackUrl: string }) {
  const [sendState, sendAction, sendPending] = useActionState(
    requestSetupEmailCodeAction,
    initialSendState
  );
  const [state, formAction, pending] = useActionState(
    confirmEmailSetupAction,
    initialConfirmState
  );
  const autoSent = useRef(false);

  // Envoi automatique du premier code à l'arrivée sur la page.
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
            : "Recevez un code à 6 chiffres par email — aucune application à installer."}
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
          />
        </div>
        {state.error && (
          <p className="text-sm text-danger" role="alert">{state.error}</p>
        )}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Activation…" : "Activer et me connecter"}
        </Button>
      </form>
    </div>
  );
}
