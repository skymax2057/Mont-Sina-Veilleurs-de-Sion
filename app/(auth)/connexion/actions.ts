"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setMfaTicket, createTicket } from "@/lib/mfa-ticket";
import { writeAuditLog } from "@/lib/audit";
import { isRateLimited, isEntityRateLimited } from "@/lib/rate-limit";
import { safeInternalPath } from "@/lib/safe-redirect";

export type LoginState = { error?: string };

const ACCOUNT_FAILURE_LIMIT = 5;
const ACCOUNT_WINDOW_MINUTES = 15;

/**
 * Étape 1 : vérifie email + mot de passe, pose un ticket MFA « pwd »
 * et redirige vers la configuration ou la vérification du second facteur.
 */
export async function authenticate(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").toLowerCase().trim();
  const password = String(formData.get("password") ?? "");
  const safeCallback = safeInternalPath(formData.get("callbackUrl"), "/tableau-de-bord");

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip");

  // Anti brute-force : 10 échecs de mot de passe par IP et par 15 min.
  if (
    await isRateLimited({
      actions: ["auth.login_failed"],
      ip,
      limit: 10,
      windowMinutes: 15,
    })
  ) {
    return {
      error: "Trop de tentatives. Veuillez réessayer dans quelques minutes.",
    };
  }

  const user = await prisma.user.findUnique({ where: { email } });

  // Anti brute-force par compte, indépendant de l'IP (attaque distribuée).
  // Vérifié avant bcrypt : un compte verrouillé ne révèle plus rien sur le mot de passe.
  if (
    user &&
    (await isEntityRateLimited({
      actions: ["auth.login_failed"],
      entityType: "User",
      entityId: user.id,
      limit: ACCOUNT_FAILURE_LIMIT,
      windowMinutes: ACCOUNT_WINDOW_MINUTES,
    }))
  ) {
    await writeAuditLog({
      actorId: null,
      action: "auth.login_locked",
      entityType: "User",
      entityId: user.id,
      ip,
    });
    return {
      error: "Trop de tentatives. Veuillez réessayer dans quelques minutes.",
    };
  }

  const valid = user?.status === "ACTIF" && (await bcrypt.compare(password, user.passwordHash));
  if (!valid || !user) {
    await writeAuditLog({
      actorId: user?.id ?? null,
      action: "auth.login_failed",
      entityType: "User",
      entityId: user?.id ?? null,
      ip,
    });
    return { error: "Email ou mot de passe incorrect, ou compte désactivé." };
  }

  await setMfaTicket(await createTicket(user.id, "pwd"));

  const target = user.mfaEnabled ? "/connexion/verification" : "/connexion/configurer";
  redirect(`${target}?callbackUrl=${encodeURIComponent(safeCallback)}`);
}
