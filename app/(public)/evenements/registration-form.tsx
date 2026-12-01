"use client";

import { useActionState } from "react";
import { registerForEvent, type RegistrationState } from "./registration-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Dictionary } from "@/lib/i18n/dictionaries";

// `seatsLeft` est une fonction (non sérialisable) — utilisée côté serveur uniquement.
type Labels = Omit<Dictionary["registration"], "seatsLeft">;

const initialState: RegistrationState = { status: "idle" };

export function RegistrationForm({ slug, labels }: { slug: string; labels: Labels }) {
  const [state, formAction, pending] = useActionState(registerForEvent, initialState);

  if (state.status === "success") {
    return (
      <Card className="border-success/30 bg-success/5">
        <CardContent className="p-6 text-center">
          <p className="text-lg font-semibold text-success">{labels.sent}</p>
          <p className="mt-2 text-sm text-ink-900">{state.message ?? labels.sentDesc}</p>
        </CardContent>
      </Card>
    );
  }

  const err = (k: string) => state.fieldErrors?.[k]?.[0];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{labels.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="slug" value={slug} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="firstName">{labels.firstName}</Label>
              <Input id="firstName" name="firstName" required autoComplete="given-name" />
              {err("firstName") && <p className="text-xs text-danger">{err("firstName")}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lastName">{labels.lastName}</Label>
              <Input id="lastName" name="lastName" required autoComplete="family-name" />
              {err("lastName") && <p className="text-xs text-danger">{err("lastName")}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="email">{labels.email}</Label>
              <Input id="email" name="email" type="email" required autoComplete="email" />
              {err("email") && <p className="text-xs text-danger">{err("email")}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">{labels.phone}</Label>
              <Input id="phone" name="phone" type="tel" autoComplete="tel" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="guests">{labels.guests}</Label>
              <Input id="guests" name="guests" type="number" min={0} max={4} defaultValue={0} />
              {err("guests") && <p className="text-xs text-danger">{err("guests")}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="message">{labels.message}</Label>
              <Input id="message" name="message" />
            </div>
          </div>

          <div className="rounded-lg bg-surface-50 p-4">
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="consent" required className="mt-1" />
              <span>
                {labels.consent} <span className="text-danger">*</span>
              </span>
            </label>
          </div>

          {state.status === "error" && state.message && (
            <p className="text-sm text-danger" role="alert">{state.message}</p>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? labels.submitting : labels.submit}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
