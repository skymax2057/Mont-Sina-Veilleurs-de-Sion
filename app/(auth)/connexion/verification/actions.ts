"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import {
  getMfaTicket,
  setMfaTicket,
  clearMfaTicket,
  bumpAttempts,
} from "@/lib/mfa-ticket";
import { verifyTotp } from "@/lib/mfa";
import { decryptSecret } from "@/lib/crypto";
import { issueMfaEmailCode, verifyMfaEmailCode } from "@/lib/mfa-email";
import { finalizeMfaLogin } from "@/lib/mfa-session";

export type TotpState = { error?: string };
export type EmailCodeState = { error?: string; sent?: boolean; email?: string };

/** Étape 2 (compte déjà configuré) : vérifie le code TOTP puis connecte. */
export async function verifyTotpAction(
  _prev: TotpState,
  formData: FormData
): Promise<TotpState> {
  const ticket = await getMfaTicket();
  const callbackUrl = String(formData.get("callbackUrl") ?? "/tableau-de-bord");
  if (!ticket || ticket.stage !== "pwd") redirect("/connexion");
  if (ticket.attempts >= 5) {
    await clearMfaTicket();
    redirect("/connexion?erreur=mfa-tentatives");
  }

  const code = String(formData.get("code") ?? "");
  const user = await prisma.user.findUnique({ where: { id: ticket.uid } });
  if (!user?.mfaSecret || !user.mfaEnabled) redirect("/connexion");

  let secret: string;
  try {
    secret = decryptSecret(user.mfaSecret);
  } catch {
    redirect("/connexion?erreur=mfa");
  }

  if (!verifyTotp(secret, code, user.email)) {
    const { cookies } = await import("next/headers");
    const store = await cookies();
    const bumped = await bumpAttempts(store.get("vs_mfa_ticket")?.value ?? "");
    if (bumped) await setMfaTicket(bumped);
    await writeAuditLog({
      actorId: user.id,
      action: "auth.mfa_failed",
      entityType: "User",
      entityId: user.id,
    });
    revalidatePath("/connexion/verification");
    return { error: "Code incorrect. Vérifiez votre application d'authentification et réessayez." };
  }

  await writeAuditLog({
    actorId: user.id,
    action: "auth.mfa_verified",
    entityType: "User",
    entityId: user.id,
    metadata: { method: "totp" },
  });
  await finalizeMfaLogin(callbackUrl);
  return {};
}

/** Envoie (ou renvoie) un code MFA par email pour un compte méthode EMAIL. */
export async function requestEmailCodeAction(
  _prev: EmailCodeState,
  _formData: FormData
): Promise<EmailCodeState> {
  const ticket = await getMfaTicket();
  if (!ticket || ticket.stage !== "pwd") redirect("/connexion");

  const user = await prisma.user.findUnique({ where: { id: ticket.uid } });
  if (!user?.mfaEnabled || user.mfaMethod !== "EMAIL") redirect("/connexion");

  const res = await issueMfaEmailCode({ id: user.id, email: user.email });
  if (!res.ok) return { error: res.error };
  return { sent: true, email: user.email };
}

/**
 * Porte de secours : envoie un code email à un compte MFA déjà configuré
 * (TOTP ou autre), pour qui n'a pas accès à son application.
 */
export async function requestEmailFallbackAction(
  _prev: EmailCodeState,
  _formData: FormData
): Promise<EmailCodeState> {
  const ticket = await getMfaTicket();
  if (!ticket || ticket.stage !== "pwd") redirect("/connexion");

  const user = await prisma.user.findUnique({ where: { id: ticket.uid } });
  if (!user?.mfaEnabled) redirect("/connexion");

  const res = await issueMfaEmailCode({ id: user.id, email: user.email });
  if (!res.ok) return { error: res.error };
  return { sent: true, email: user.email };
}

/** Vérifie le code de la porte de secours email puis connecte. */
export async function verifyEmailFallbackAction(
  _prev: TotpState,
  formData: FormData
): Promise<TotpState> {
  const ticket = await getMfaTicket();
  const callbackUrl = String(formData.get("callbackUrl") ?? "/tableau-de-bord");
  if (!ticket || ticket.stage !== "pwd") redirect("/connexion");
  if (ticket.attempts >= 5) {
    await clearMfaTicket();
    redirect("/connexion?erreur=mfa-tentatives");
  }

  const code = String(formData.get("code") ?? "");
  const user = await prisma.user.findUnique({ where: { id: ticket.uid } });
  if (!user?.mfaEnabled) redirect("/connexion");

  const result = await verifyMfaEmailCode(user.id, code);
  if (result !== "ok") {
    if (result !== "none") {
      const { cookies } = await import("next/headers");
      const store = await cookies();
      const bumped = await bumpAttempts(store.get("vs_mfa_ticket")?.value ?? "");
      if (bumped) await setMfaTicket(bumped);
    }
    await writeAuditLog({
      actorId: user.id,
      action: "auth.mfa_failed",
      entityType: "User",
      entityId: user.id,
      metadata: { method: "email_fallback", reason: result },
    });
    revalidatePath("/connexion/verification");
    const messages: Record<string, string> = {
      none: "Demandez d'abord un code par email.",
      expired: "Code expiré. Demandez-en un nouveau.",
      locked: "Trop de tentatives pour ce code. Demandez-en un nouveau.",
      invalid: "Code incorrect. Vérifiez l'email reçu et réessayez.",
    };
    return { error: messages[result] ?? "Code incorrect." };
  }

  await writeAuditLog({
    actorId: user.id,
    action: "auth.mfa_verified",
    entityType: "User",
    entityId: user.id,
    metadata: { method: "email_fallback" },
  });
  await finalizeMfaLogin(callbackUrl);
  return {};
}

/** Vérifie le code email MFA puis connecte (méthode EMAIL). */
export async function verifyEmailCodeAction(
  _prev: TotpState,
  formData: FormData
): Promise<TotpState> {
  const ticket = await getMfaTicket();
  const callbackUrl = String(formData.get("callbackUrl") ?? "/tableau-de-bord");
  if (!ticket || ticket.stage !== "pwd") redirect("/connexion");
  if (ticket.attempts >= 5) {
    await clearMfaTicket();
    redirect("/connexion?erreur=mfa-tentatives");
  }

  const code = String(formData.get("code") ?? "");
  const user = await prisma.user.findUnique({ where: { id: ticket.uid } });
  if (!user?.mfaEnabled || user.mfaMethod !== "EMAIL") redirect("/connexion");

  const result = await verifyMfaEmailCode(user.id, code);
  if (result !== "ok") {
    if (result !== "none") {
      const { cookies } = await import("next/headers");
      const store = await cookies();
      const bumped = await bumpAttempts(store.get("vs_mfa_ticket")?.value ?? "");
      if (bumped) await setMfaTicket(bumped);
    }
    await writeAuditLog({
      actorId: user.id,
      action: "auth.mfa_failed",
      entityType: "User",
      entityId: user.id,
      metadata: { method: "email", reason: result },
    });
    revalidatePath("/connexion/verification");
    const messages: Record<string, string> = {
      none: "Demandez d'abord un code par email.",
      expired: "Code expiré. Demandez-en un nouveau.",
      locked: "Trop de tentatives pour ce code. Demandez-en un nouveau.",
      invalid: "Code incorrect. Vérifiez l'email reçu et réessayez.",
    };
    return { error: messages[result] ?? "Code incorrect." };
  }

  await writeAuditLog({
    actorId: user.id,
    action: "auth.mfa_verified",
    entityType: "User",
    entityId: user.id,
    metadata: { method: "email" },
  });
  await finalizeMfaLogin(callbackUrl);
  return {};
}


