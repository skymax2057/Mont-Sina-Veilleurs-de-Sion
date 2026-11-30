"use client";

import { useActionState } from "react";
import { submitContactRequest, type ContactFormState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const initialState: ContactFormState = { status: "idle" };

export function ContactForm() {
  const [state, formAction, pending] = useActionState(submitContactRequest, initialState);

  if (state.status === "success") {
    return (
      <Card className="border-success/30 bg-success/5">
        <CardContent className="p-6 text-center">
          <p className="text-lg font-semibold text-success">Demande envoyée</p>
          <p className="mt-2 text-sm text-ink-900">{state.message}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Être recontacté</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Nom ou pseudonyme</Label>
            <Input id="name" name="name" required autoComplete="name" />
            {state.fieldErrors?.name && (
              <p className="text-xs text-danger">{state.fieldErrors.name[0]}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="channel">Moyen de contact</Label>
              <select
                id="channel"
                name="channel"
                required
                className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500"
              >
                <option value="">Choisir…</option>
                <option value="EMAIL">Email</option>
                <option value="TELEPHONE">Téléphone</option>
                <option value="WHATSAPP">WhatsApp</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="value">Votre contact</Label>
              <Input id="value" name="value" required placeholder="ex. votre@email.com" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="subject">Votre demande</Label>
            <Textarea
              id="subject"
              name="subject"
              required
              placeholder="Dites-nous comment nous pouvons vous aider…"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="callbackPreference">Préférence de rappel (facultatif)</Label>
            <Input id="callbackPreference" name="callbackPreference" placeholder="ex. week-ends, après 18h" />
          </div>

          <div className="space-y-3 rounded-lg bg-surface-50 p-4">
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="consentContact" required className="mt-1" />
              <span>
                J'accepte d'être recontacté par l'équipe d'accueil.{" "}
                <span className="text-danger">*</span>
              </span>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="consentNews" className="mt-1" />
              <span>Je souhaite recevoir les annonces et nouvelles de l'église (facultatif).</span>
            </label>
            <p className="text-xs text-ink-secondary">
              Nous utilisons ces informations uniquement pour vous recontacter. Vous pouvez
              retirer votre accord à tout moment.
            </p>
          </div>

          {state.status === "error" && state.message && (
            <p className="text-sm text-danger" role="alert">{state.message}</p>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? "Envoi en cours…" : "Envoyer ma demande"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
