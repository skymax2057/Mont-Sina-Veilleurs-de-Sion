"use client";

import { useActionState } from "react";
import { submitContactRequest, type ContactFormState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type ContactLabels = Dictionary["contactForm"];

const initialState: ContactFormState = { status: "idle" };

export function ContactForm({ labels }: { labels: ContactLabels }) {
  const [state, formAction, pending] = useActionState(submitContactRequest, initialState);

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

  return (
    <Card>
      <CardHeader>
        <CardTitle>{labels.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">{labels.name}</Label>
            <Input id="name" name="name" required autoComplete="name" />
            {state.fieldErrors?.name && (
              <p className="text-xs text-danger">{state.fieldErrors.name[0]}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="channel">{labels.channel}</Label>
              <select
                id="channel"
                name="channel"
                required
                className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500"
              >
                <option value="">{labels.choose}</option>
                <option value="EMAIL">Email</option>
                <option value="TELEPHONE">{labels.phone}</option>
                <option value="WHATSAPP">WhatsApp</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="value">{labels.yourContact}</Label>
              <Input id="value" name="value" required placeholder={labels.placeholderContact} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="subject">{labels.subject}</Label>
            <Textarea
              id="subject"
              name="subject"
              required
              placeholder={labels.placeholderSubject}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="callbackPreference">{labels.callback}</Label>
            <Input id="callbackPreference" name="callbackPreference" placeholder={labels.placeholderCallback} />
          </div>

          <div className="space-y-3 rounded-lg bg-surface-50 p-4">
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="consentContact" required className="mt-1" />
              <span>
                {labels.consent1}{" "}
                <span className="text-danger">*</span>
              </span>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="consentNews" className="mt-1" />
              <span>{labels.consent2}</span>
            </label>
            <p className="text-xs text-ink-secondary">{labels.consentNote}</p>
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
