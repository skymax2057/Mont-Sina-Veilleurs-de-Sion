"use client";

import { useActionState } from "react";
import {
  requestEmailMfaSwitchAction,
  confirmEmailMfaSwitchAction,
  type EmailSwitchState,
  type RegenerateState,
} from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialSendState: EmailSwitchState = {};
const initialConfirmState: RegenerateState = {};

/**
 * Bascule du second facteur vers le code email : mot de passe → envoi
 * d'un code → saisie du code → méthode EMAIL active.
 */
export function SwitchEmailForm() {
  const [sendState, sendAction, sendPending] = useActionState(
    requestEmailMfaSwitchAction,
    initialSendState
  );
  const [state, formAction, pending] = useActionState(
    confirmEmailMfaSwitchAction,
    initialConfirmState
  );

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-sm text-ink-secondary">
          {sendState.sent
            ? `Un code à 6 chiffres a été envoyé à ${sendState.email}. Il est valable 10 minutes.`
            : "Passez au code de vérification par email : plus besoin d'application d'authentification, un code à 6 chiffres vous sera envoyé à chaque connexion."}
        </p>
        {sendState.error && (
          <p className="text-sm text-danger" role="alert">{sendState.error}</p>
        )}
        <form action={sendAction} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="switch-password">Mot de passe actuel</Label>
            <Input
              id="switch-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
            />
          </div>
          <Button type="submit" variant="outline" className="w-full" disabled={sendPending}>
            {sendPending
              ? "Envoi…"
              : sendState.sent
                ? "Renvoyer le code"
                : "Recevoir mon code par email"}
          </Button>
        </form>
      </div>

      {sendState.sent && (
        <form action={formAction} className="space-y-4 border-t border-slate-200 pt-4">
          <div className="space-y-1.5">
            <Label htmlFor="switch-code">Code reçu par email</Label>
            <Input
              id="switch-code"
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
          {state.success && (
            <p className="text-sm text-success" role="status">{state.success}</p>
          )}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Activation…" : "Activer le code par email"}
          </Button>
        </form>
      )}
    </div>
  );
}
