"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { isRateLimited } from "@/lib/rate-limit";

export type NewsletterState = {
  status: "idle" | "success" | "error";
  message?: string;
};

const schema = z.object({
  email: z.string().trim().email().max(254),
  lang: z.enum(["fr", "en"]).default("fr"),
});

const MESSAGES = {
  fr: {
    success: "Merci ! Vous êtes bien inscrit(e) à la newsletter.",
    already: "Cette adresse est déjà inscrite — merci !",
    invalid: "Merci de saisir une adresse email valide.",
    limited: "Trop de tentatives. Merci de réessayer plus tard.",
    error: "Une erreur est survenue. Merci de réessayer.",
  },
  en: {
    success: "Thank you! You are now subscribed to the newsletter.",
    already: "This address is already subscribed — thank you!",
    invalid: "Please enter a valid email address.",
    limited: "Too many attempts. Please try again later.",
    error: "Something went wrong. Please try again.",
  },
} as const;

/** Inscription newsletter publique (footer). Idempotente : upsert par email. */
export async function subscribeNewsletter(
  _prev: NewsletterState,
  formData: FormData
): Promise<NewsletterState> {
  const parsed = schema.safeParse({
    email: formData.get("email"),
    lang: formData.get("lang") ?? "fr",
  });
  const lang = parsed.success ? parsed.data.lang : "fr";
  const m = MESSAGES[lang];

  if (!parsed.success) {
    return { status: "error", message: m.invalid };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip");

  if (
    await isRateLimited({
      actions: ["newsletter.subscribed"],
      ip,
      limit: 5,
      windowMinutes: 60,
    })
  ) {
    return { status: "error", message: m.limited };
  }

  try {
    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.newsletterSubscriber.findUnique({
      where: { email },
      select: { id: true },
    });

    if (!existing) {
      await prisma.newsletterSubscriber.create({
        data: { email, lang, source: "footer" },
      });
      await writeAuditLog({
        actorId: null,
        action: "newsletter.subscribed",
        entityType: "NewsletterSubscriber",
        entityId: email,
        metadata: { lang, source: "footer" },
        ip,
      });
      return { status: "success", message: m.success };
    }
    return { status: "success", message: m.already };
  } catch {
    return { status: "error", message: m.error };
  }
}
