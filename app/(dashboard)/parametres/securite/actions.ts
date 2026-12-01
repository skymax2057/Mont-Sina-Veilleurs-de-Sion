"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth/permissions";
import { writeAuditLog } from "@/lib/audit";
import { generateTotpSecret } from "@/lib/mfa";
import { encryptSecret } from "@/lib/crypto";

export type RegenerateState = { error?: string; success?: string };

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
