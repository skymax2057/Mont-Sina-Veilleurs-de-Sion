"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  requestResetAction,
  confirmResetAction,
  type ResetRequestState,
  type ResetConfirmState,
} from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const initialRequest: ResetRequestState = {};
const initialConfirm: ResetConfirmState = {};

/** Étape 1 : demande du code par email. */
export function RequestResetForm() {
  const [state, formAction, pending] = useActionState(requestResetAction, initialRequest);

  if (state.sent) {
    return (
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <CardTitle>Vérifiez votre email</CardTitle>
          <CardDescription>
            Si un compte existe pour <strong>{state.email}</strong>, un code à 6 chiffres
            vient d'être envoyé. Il est valable 30 minutes — pensez aux spams.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-center">
          <Button asChild className="w-full">
            <Link href="/mot-de-passe-oublie">
              J'ai reçu le code — continuer
            </Link>
          </Button>
          <p className="text-xs text-muted-foreground">
            Pas d'email ? Vérifiez vos courriers indésirables ou{" "}
            <Link href="/connexion" className="underline">retour à la connexion</Link>.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md shadow-xl">
      <CardHeader className="text-center">
        <CardTitle>Mot de passe oublié ?</CardTitle>
        <CardDescription>
          Saisissez l'adresse email de votre compte. Vous recevrez un code à 6 chiffres
          pour choisir un nouveau mot de passe.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reset-email">Email</Label>
            <Input
              id="reset-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="vous@exemple.com"
            />
          </div>
          {state.error && (
            <p className="text-sm text-danger" role="alert">{state.error}</p>
          )}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Envoi…" : "Recevoir le code"}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          <Link href="/connexion" className="underline">Retour à la connexion</Link>
        </p>
      </CardContent>
    </Card>
  );
}

/** Étape 2 : code + nouveau mot de passe. */
export function ConfirmResetForm({ email }: { email: string }) {
  const [state, formAction, pending] = useActionState(confirmResetAction, initialConfirm);

  return (
    <Card className="w-full max-w-md shadow-xl">
      <CardHeader className="text-center">
        <CardTitle>Nouveau mot de passe</CardTitle>
        <CardDescription>
          Code envoyé à <strong>{email}</strong> — valable 30 minutes.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reset-code">Code reçu par email</Label>
            <Input
              id="reset-code"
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
          <div className="space-y-1.5">
            <Label htmlFor="reset-password">Nouveau mot de passe</Label>
            <Input
              id="reset-password"
              name="password"
              type="password"
              required
              minLength={10}
              autoComplete="new-password"
            />
            <p className="text-xs text-muted-foreground">10 caractères minimum.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reset-confirm">Confirmer le mot de passe</Label>
            <Input
              id="reset-confirm"
              name="confirm"
              type="password"
              required
              minLength={10}
              autoComplete="new-password"
            />
          </div>
          {state.error && (
            <p className="text-sm text-danger" role="alert">{state.error}</p>
          )}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Enregistrement…" : "Réinitialiser le mot de passe"}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          <Link href="/mot-de-passe-oublie" className="underline">
            Demander un nouveau code
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
