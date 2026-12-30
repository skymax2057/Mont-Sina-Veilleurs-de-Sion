"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth/permissions";
import { writeAuditLog } from "@/lib/audit";
import { generateTotpSecret } from "@/lib/mfa";
import { encryptSecret } from "@/lib/crypto";
import { issueMfaEmailCode, verifyMfaEmailCode } from "@/lib/mfa-email";

export type RegenerateState = { error?: string; success?: string };
export type EmailSwitchState = { error?: string; sent?: boolean; email?: string };

/**
 * Régénère le secret TOTP de l'utilisateur connecté.
 * Exige le mot de passe pour confirmer l'identité. Le MFA est désactivé
 * jusqu'à ce que l'utilisateur re-scanne le nouveau QR code.
 */
export async function regenerateMfaSecretAction(
  _prev: RegenerateState,
  formData: FormData
): Promise<RegenerateState> {
  const user = await getSessionUser();
  if (!user) return { error: "Session expirée." };

  const password = String(formData.get("password") ?? "");
  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!dbUser || !(await bcrypt.compare(password, dbUser.passwordHash))) {
    await writeAuditLog({
      actorId: user.id,
      action: "security.mfa_regenerate_denied",
      entityType: "User",
      entityId: user.id,
    });
    return { error: "Mot de passe incorrect." };
  }

  const newSecret = encryptSecret(generateTotpSecret());
  await prisma.user.update({
    where: { id: user.id },
    data: { mfaSecret: newSecret, mfaEnabled: false },
  });
  await writeAuditLog({
    actorId: user.id,
    action: "security.mfa_regenerated",
    entityType: "User",
    entityId: user.id,
  });

  revalidatePath("/parametres/securite");
  return { success: "Secret régénéré. Scannez le nouveau QR code pour réactiver la double authentification." };
}

/**
 * Étape 1 du passage au code email : vérifie le mot de passe puis envoie
 * un code MFA à l'adresse du compte. Le MFA reste actif pendant le changement.
 */
export async function requestEmailMfaSwitchAction(
  _prev: EmailSwitchState,
  formData: FormData
): Promise<EmailSwitchState> {
  const user = await getSessionUser();
  if (!user) return { error: "Session expirée." };

  const password = String(formData.get("password") ?? "");
  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!dbUser || !(await bcrypt.compare(password, dbUser.passwordHash))) {
    await writeAuditLog({
      actorId: user.id,
      action: "security.mfa_switch_denied",
      entityType: "User",
      entityId: user.id,
    });
    return { error: "Mot de passe incorrect." };
  }

  const res = await issueMfaEmailCode({ id: dbUser.id, email: dbUser.email });
  if (!res.ok) return { error: res.error };
  return { sent: true, email: dbUser.email };
}

/** Étape 2 : vérifie le code email et bascule la méthode MFA sur EMAIL. */
export async function confirmEmailMfaSwitchAction(
  _prev: RegenerateState,
  formData: FormData
): Promise<RegenerateState> {
  const user = await getSessionUser();
  if (!user) return { error: "Session expirée." };

  const code = String(formData.get("code") ?? "");
  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!dbUser?.mfaEnabled || dbUser.mfaMethod === "EMAIL") {
    return { error: "Aucune méthode à changer." };
  }

  const result = await verifyMfaEmailCode(dbUser.id, code);
  if (result !== "ok") {
    await writeAuditLog({
      actorId: user.id,
      action: "security.mfa_switch_failed",
      entityType: "User",
      entityId: user.id,
      metadata: { reason: result },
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
    where: { id: dbUser.id },
    data: { mfaMethod: "EMAIL" },
  });
  await writeAuditLog({
    actorId: user.id,
    action: "security.mfa_method_changed",
    entityType: "User",
    entityId: user.id,
    metadata: { from: dbUser.mfaMethod ?? "TOTP", to: "EMAIL" },
  });

  revalidatePath("/parametres/securite");
  return {
    success:
      "Méthode MFA modifiée : vous recevrez désormais un code à 6 chiffres par email à chaque connexion.",
  };
}
