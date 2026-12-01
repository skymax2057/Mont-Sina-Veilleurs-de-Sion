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
import { finalizeMfaLogin } from "@/lib/mfa-session";

export type TotpState = { error?: string };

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
  });
  await finalizeMfaLogin(callbackUrl);
  return {};
}


