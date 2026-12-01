"use client";

import { useActionState } from "react";
import { regenerateMfaSecretAction, type RegenerateState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: RegenerateState = {};

export function RegenerateForm() {
  const [state, formAction, pending] = useActionState(regenerateMfaSecretAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="password">Mot de passe actuel</Label>
        <Input id="password" name="password" type="password" required autoComplete="current-password" />
      </div>
      {state.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}
      {state.success && <p className="text-sm text-success" role="status">{state.success}</p>}
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "Régénération…" : "Régénérer le secret MFA"}
      </Button>
    </form>
  );
}
