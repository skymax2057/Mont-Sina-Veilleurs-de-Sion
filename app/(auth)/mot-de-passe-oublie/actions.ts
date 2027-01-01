"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import {
  getMfaTicket,
  setMfaTicket,
  clearMfaTicket,
  createTicket,
  bumpAttempts,
} from "@/lib/mfa-ticket";
import { isRateLimited } from "@/lib/rate-limit";
import {
  issuePasswordResetCode,
  consumePasswordResetCode,
  markResetCodeConsumed,
  setNewPassword,
} from "@/lib/password-reset";

export type ResetRequestState = { error?: string; sent?: boolean; email?: string };
export type ResetConfirmState = { error?: string };

const RESET_TICKET_TTL_MS = 30 * 60 * 1000;

/**
 * Étape 1 : envoie un code de réinitialisation si le compte existe.
 * Réponse volontairement identique que le compte existe ou non
 * (pas d'énumération d'utilisateurs).
 */
export async function requestResetAction(
  _prev: ResetRequestState,
  formData: FormData
): Promise<ResetRequestState> {
  const email = String(formData.get("email") ?? "").toLowerCase().trim();
  if (!email) return { error: "Veuillez saisir votre adresse email." };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip");

  // Anti spam : 5 demandes par IP et par 15 min.
  if (
    await isRateLimited({
      actions: ["auth.reset_requested"],
      ip,
      limit: 5,
      windowMinutes: 15,
    })
  ) {
    return { error: "Trop de demandes. Veuillez réessayer plus tard." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (user?.status === "ACTIF") {
    await writeAuditLog({
      actorId: user.id,
      action: "auth.reset_requested",
      entityType: "User",
      entityId: user.id,
      ip,
    });
    const res = await issuePasswordResetCode({ id: user.id, email: user.email });
    if (!res.ok) {
      // Cooldown/limite interne : on l'affiche, ce n'est pas de l'énumération
      // (le compte existe forcément ici).
      return { error: res.error };
    }
    await setMfaTicket(
      await createTicket(user.id, "reset", 0, RESET_TICKET_TTL_MS),
      Math.floor(RESET_TICKET_TTL_MS / 1000)
    );
  }

  // Réponse générique : ne révèle jamais si le compte existe.
  return { sent: true, email };
}

/** Étape 2 : vérifie le code et définit le nouveau mot de passe. */
export async function confirmResetAction(
  _prev: ResetConfirmState,
  formData: FormData
): Promise<ResetConfirmState> {
  const ticket = await getMfaTicket();
  if (!ticket || ticket.stage !== "reset") redirect("/mot-de-passe-oublie");
  if (ticket.attempts >= 5) {
    await clearMfaTicket();
    redirect("/mot-de-passe-oublie?erreur=tentatives");
  }

  const code = String(formData.get("code") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < 10) {
    return { error: "Le mot de passe doit contenir au moins 10 caractères." };
  }
  if (password !== confirm) {
    return { error: "Les deux mots de passe ne correspondent pas." };
  }

  const user = await prisma.user.findUnique({ where: { id: ticket.uid } });
  if (!user || user.status !== "ACTIF") redirect("/mot-de-passe-oublie");

  const result = await consumePasswordResetCode(user.id, code);
  if (result !== "ok") {
    if (result !== "none") {
      const { cookies } = await import("next/headers");
      const store = await cookies();
      const bumped = await bumpAttempts(store.get("vs_mfa_ticket")?.value ?? "");
      if (bumped) await setMfaTicket(bumped);
    }
    await writeAuditLog({
      actorId: user.id,
      action: "auth.reset_failed",
      entityType: "User",
      entityId: user.id,
      metadata: { reason: result },
    });
    const messages: Record<string, string> = {
      none: "Demandez d'abord un code de réinitialisation.",
      expired: "Code expiré. Demandez-en un nouveau.",
      locked: "Trop de tentatives pour ce code. Demandez-en un nouveau.",
      invalid: "Code incorrect. Vérifiez l'email reçu et réessayez.",
    };
    return { error: messages[result] ?? "Code incorrect." };
  }

  await setNewPassword(user.id, password);
  await markResetCodeConsumed(user.id);
  await clearMfaTicket();
  redirect("/connexion?reset=ok");
}
