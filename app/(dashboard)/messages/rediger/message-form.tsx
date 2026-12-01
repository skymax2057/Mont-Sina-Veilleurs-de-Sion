"use client";

import { useActionState } from "react";
import { sendMessageAction, type MessageFormState } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const initialState: MessageFormState = { status: "idle" };

type Recipient = { id: string; displayName: string; email: string };

export function MessageForm({
  recipients,
  defaultRecipientId,
  defaultSubject,
}: {
  recipients: Recipient[];
  defaultRecipientId?: string;
  defaultSubject?: string;
}) {
  const [state, formAction, pending] = useActionState(sendMessageAction, initialState);
  const err = (k: string) => state.fieldErrors?.[k]?.[0];

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="recipientId">Destinataire</Label>
        <select
          id="recipientId"
          name="recipientId"
          required
          defaultValue={defaultRecipientId ?? ""}
          className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500"
        >
          <option value="">Choisir un membre de l'équipe…</option>
          {recipients.map((r) => (
            <option key={r.id} value={r.id}>
              {r.displayName} — {r.email}
            </option>
          ))}
        </select>
        {err("recipientId") && <p className="text-xs text-danger">{err("recipientId")}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="subject">Sujet</Label>
        <Input id="subject" name="subject" required maxLength={150} defaultValue={defaultSubject} />
        {err("subject") && <p className="text-xs text-danger">{err("subject")}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="body">Message</Label>
        <Textarea id="body" name="body" required rows={8} maxLength={5000} />
        {err("body") && <p className="text-xs text-danger">{err("body")}</p>}
      </div>

      {state.status === "error" && state.message && (
        <p className="text-sm text-danger" role="alert">{state.message}</p>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Envoi…" : "Envoyer"}
        </Button>
        <Button type="button" variant="outline" onClick={() => history.back()}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
