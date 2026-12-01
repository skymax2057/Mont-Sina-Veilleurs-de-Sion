"use client";

import { useActionState } from "react";
import { verifyTotpAction, type TotpState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: TotpState = {};

export function TotpForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, formAction, pending] = useActionState(verifyTotpAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <div className="space-y-1.5">
        <Label htmlFor="code">Code à 6 chiffres</Label>
        <Input
          id="code"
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
  );
}
