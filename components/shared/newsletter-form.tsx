"use client";

import { useActionState } from "react";
import { subscribeNewsletter, type NewsletterState } from "@/app/(public)/newsletter-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Labels = {
  placeholder: string;
  button: string;
};

export function NewsletterForm({ lang, labels }: { lang: "fr" | "en"; labels: Labels }) {
  const [state, formAction, pending] = useActionState<NewsletterState, FormData>(
    subscribeNewsletter,
    { status: "idle" }
  );

  return (
    <form action={formAction} className="w-full">
      <input type="hidden" name="lang" value={lang} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          type="email"
          name="email"
          required
          placeholder={labels.placeholder}
          aria-label={labels.placeholder}
          className="h-11 flex-1 rounded-full border-white/15 bg-white/5 text-white placeholder:text-white/40 focus-visible:border-brand-gold-400 focus-visible:ring-brand-gold-400"
        />
        <Button
          type="submit"
          disabled={pending}
          className="h-11 rounded-full bg-gold-gradient px-6 font-semibold text-brand-navy-900 hover:brightness-110"
        >
          {pending ? "…" : labels.button}
        </Button>
      </div>
      {state.status !== "idle" && state.message && (
        <p
          className={cn(
            "mt-2.5 text-sm",
            state.status === "success" ? "text-brand-gold-300" : "text-red-300"
          )}
          role="status"
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
