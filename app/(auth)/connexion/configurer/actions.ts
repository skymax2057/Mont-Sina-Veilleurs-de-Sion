"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { getMfaTicket, clearMfaTicket } from "@/lib/mfa-ticket";
import { verifyTotp } from "@/lib/mfa";
import { decryptSecret } from "@/lib/crypto";
import { finalizeMfaLogin } from "@/lib/mfa-session";

export type SetupState = { error?: string };

/** Étape 2 bis (première connexion) : confirme le code et active le MFA. */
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
    });
    return { error: "Code incorrect. Scannez à nouveau le QR code et réessayez." };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { mfaEnabled: true },
  });
  await writeAuditLog({
    actorId: user.id,
    action: "auth.mfa_enabled",
    entityType: "User",
    entityId: user.id,
  });
  await finalizeMfaLogin(callbackUrl);
  return {};
}
