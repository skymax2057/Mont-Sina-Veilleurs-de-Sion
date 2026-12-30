"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { getMfaTicket, clearMfaTicket, bumpAttempts, setMfaTicket } from "@/lib/mfa-ticket";
import { verifyTotp } from "@/lib/mfa";
import { decryptSecret } from "@/lib/crypto";
import { issueMfaEmailCode, verifyMfaEmailCode } from "@/lib/mfa-email";
import { finalizeMfaLogin } from "@/lib/mfa-session";

export type SetupState = { error?: string };
export type EmailSetupState = { error?: string; sent?: boolean; email?: string };

async function getEnrollmentUser() {
  const ticket = await getMfaTicket();
  if (!ticket || ticket.stage !== "pwd") redirect("/connexion");
  if (ticket.attempts >= 5) {
    await clearMfaTicket();
    redirect("/connexion?erreur=mfa-tentatives");
  }
  const user = await prisma.user.findUnique({ where: { id: ticket.uid } });
  if (!user || user.mfaEnabled) redirect("/connexion");
  return { ticket, user };
}

/** Envoie un code MFA par email pour l'enrôlement (choix « email »). */
export async function requestSetupEmailCodeAction(
  _prev: EmailSetupState,
  _formData: FormData
): Promise<EmailSetupState> {
  const { user } = await getEnrollmentUser();
  const res = await issueMfaEmailCode({ id: user.id, email: user.email });
  if (!res.ok) return { error: res.error };
  return { sent: true, email: user.email };
}

/** Confirme le code email et active le MFA (méthode EMAIL). */
export async function confirmEmailSetupAction(
  _prev: SetupState,
  formData: FormData
): Promise<SetupState> {
  const ticket = await getMfaTicket();
  const callbackUrl = String(formData.get("callbackUrl") ?? "/tableau-de-bord");
  if (!ticket || ticket.stage !== "pwd") redirect("/connexion");
  if (ticket.attempts >= 5) {
    await clearMfaTicket();
    redirect("/connexion?erreur=mfa-tentatives");
  }

  const code = String(formData.get("code") ?? "");
  const user = await prisma.user.findUnique({ where: { id: ticket.uid } });
  if (!user) redirect("/connexion");

  const result = await verifyMfaEmailCode(user.id, code);
  if (result !== "ok") {
    const { cookies } = await import("next/headers");
    const store = await cookies();
    const bumped = await bumpAttempts(store.get("vs_mfa_ticket")?.value ?? "");
    if (bumped) await setMfaTicket(bumped);
    await writeAuditLog({
      actorId: user.id,
      action: "auth.mfa_setup_failed",
      entityType: "User",
      entityId: user.id,
      metadata: { method: "email", reason: result },
    });
    const messages: Record<string, string> = {
      none: "Demandez d'abord un code par email.",
      expired: "Code expiré. Demandez-en un nouveau.",
      locked: "Trop de tentatives pour ce code. Demandez-en un nouveau.",
      invalid: "Code incorrect. Vérifiez l'email reçu et réessayez.",
    };
    return { error: messages[result] ?? "Code incorrect." };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { mfaEnabled: true, mfaMethod: "EMAIL" },
  });
  await writeAuditLog({
    actorId: user.id,
    action: "auth.mfa_enabled",
    entityType: "User",
    entityId: user.id,
    metadata: { method: "email" },
  });
  await finalizeMfaLogin(callbackUrl);
  return {};
}

/** Étape 2 bis (première connexion) : confirme le code TOTP et active le MFA. */
export async function confirmSetupAction(
  _prev: SetupState,
  formData: FormData
): Promise<SetupState> {
  const ticket = await getMfaTicket();
  const callbackUrl = String(formData.get("callbackUrl") ?? "/tableau-de-bord");
  if (!ticket || ticket.stage !== "pwd") redirect("/connexion");
  if (ticket.attempts >= 5) {
    await clearMfaTicket();
    redirect("/connexion?erreur=mfa-tentatives");
  }

  const code = String(formData.get("code") ?? "");
  const user = await prisma.user.findUnique({ where: { id: ticket.uid } });
  if (!user?.mfaSecret) redirect("/connexion");

  let secret: string;
  try {
    secret = decryptSecret(user.mfaSecret);
  } catch {
    redirect("/connexion?erreur=mfa");
  }

  if (!verifyTotp(secret, code, user.email)) {
    await writeAuditLog({
      actorId: user.id,
      action: "auth.mfa_setup_failed",
      entityType: "User",
      entityId: user.id,
      metadata: { method: "totp" },
    });
    return { error: "Code incorrect. Scannez à nouveau le QR code et réessayez." };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { mfaEnabled: true, mfaMethod: "TOTP" },
  });
  await writeAuditLog({
    actorId: user.id,
    action: "auth.mfa_enabled",
    entityType: "User",
    entityId: user.id,
    metadata: { method: "totp" },
  });
  await finalizeMfaLogin(callbackUrl);
  return {};
}
