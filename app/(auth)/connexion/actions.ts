"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setMfaTicket, createTicket } from "@/lib/mfa-ticket";

export type LoginState = { error?: string };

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
  const callbackUrl = String(formData.get("callbackUrl") ?? "/tableau-de-bord");
  const safeCallback = callbackUrl.startsWith("/") ? callbackUrl : "/tableau-de-bord";

  const user = await prisma.user.findUnique({ where: { email } });
  const valid = user?.status === "ACTIF" && (await bcrypt.compare(password, user.passwordHash));
  if (!valid || !user) {
    return { error: "Email ou mot de passe incorrect, ou compte désactivé." };
  }

  await setMfaTicket(await createTicket(user.id, "pwd"));

  const target = user.mfaEnabled ? "/connexion/verification" : "/connexion/configurer";
  redirect(`${target}?callbackUrl=${encodeURIComponent(safeCallback)}`);
}
