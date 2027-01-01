import { createHash, randomInt } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { writeAuditLog } from "@/lib/audit";

// Réinitialisation de mot de passe : code à 6 chiffres à usage unique.
// Hash SHA-256 salé (préfixe distinct des codes MFA), expire après 30 min,
// 5 tentatives max, renvoi limité (1/60 s, 5/heure).
// Séparé des codes MFA : un code de reset ne peut pas servir de 2FA.

const CODE_TTL_MS = 30 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;
const HOURLY_LIMIT = 5;

function hashCode(code: string, userId: string): string {
  const secret =
    process.env.MFA_SECRET_KEY ??
    process.env.AUTH_SECRET ??
    "dev-only-insecure-key-change-me";
  return createHash("sha256")
    .update(`pwd-reset:${secret}:${userId}:${code}`)
    .digest("hex");
}

export type IssueResult = { ok: true } | { ok: false; error: string };

/** Génère, stocke (hashé) et envoie un code de réinitialisation par email. */
export async function issuePasswordResetCode(user: {
  id: string;
  email: string;
}): Promise<IssueResult> {
  const now = new Date();

  const last = await prisma.passwordResetCode.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  if (last && now.getTime() - last.createdAt.getTime() < RESEND_COOLDOWN_MS) {
    return { ok: false, error: "Un code vient d'être envoyé. Patientez une minute." };
  }

  const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const sentLastHour = await prisma.passwordResetCode.count({
    where: { userId: user.id, createdAt: { gte: hourAgo } },
  });
  if (sentLastHour >= HOURLY_LIMIT) {
    return {
      ok: false,
      error: "Trop de codes demandés. Réessayez dans une heure.",
    };
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");

  const created = await prisma.$transaction([
    prisma.passwordResetCode.updateMany({
      where: { userId: user.id, consumedAt: null },
      data: { consumedAt: now },
    }),
    prisma.passwordResetCode.create({
      data: {
        userId: user.id,
        codeHash: hashCode(code, user.id),
        expiresAt: new Date(now.getTime() + CODE_TTL_MS),
      },
      select: { id: true },
    }),
  ]);
  const createdId = created[1].id;

  const sent = await sendEmail({
    to: user.email,
    subject: "Réinitialisation de votre mot de passe — Veilleurs de Sion",
    heading: "Réinitialisation du mot de passe",
    fields: [
      { label: "Code", value: code },
      { label: "Valable", value: "30 minutes" },
    ],
    body: "Si vous n'avez pas demandé cette réinitialisation, ignorez cet email — votre mot de passe actuel reste inchangé.",
  });

  if (!sent) {
    // L'envoi a échoué : on supprime le code pour ne pas consommer le quota.
    await prisma.passwordResetCode.delete({ where: { id: createdId } }).catch(() => {});
    return {
      ok: false,
      error: "Le serveur d'email est indisponible. Réessayez ou contactez un administrateur.",
    };
  }
  return { ok: true };
}

export type VerifyResult = "ok" | "invalid" | "expired" | "locked" | "none";

/** Vérifie un code de réinitialisation. Le consomme uniquement si le mot de passe est ensuite changé. */
export async function consumePasswordResetCode(
  userId: string,
  code: string
): Promise<VerifyResult> {
  const cleaned = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(cleaned)) return "invalid";

  const record = await prisma.passwordResetCode.findFirst({
    where: { userId, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!record) return "none";

  const now = new Date();
  if (record.expiresAt < now) {
    await prisma.passwordResetCode.update({
      where: { id: record.id },
      data: { consumedAt: now },
    });
    return "expired";
  }
  if (record.attempts >= MAX_ATTEMPTS) return "locked";

  await prisma.passwordResetCode.update({
    where: { id: record.id },
    data: { attempts: { increment: 1 } },
  });

  if (hashCode(cleaned, userId) !== record.codeHash) return "invalid";
  return "ok";
}

/** Marque le code comme consommé après un changement de mot de passe réussi. */
export async function markResetCodeConsumed(userId: string) {
  const now = new Date();
  await prisma.passwordResetCode.updateMany({
    where: { userId, consumedAt: null },
    data: { consumedAt: now },
  });
}

/** Change le mot de passe (hash bcrypt) — utilisé par le flux de reset. */
export async function setNewPassword(userId: string, password: string) {
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });
  await writeAuditLog({
    actorId: userId,
    action: "auth.password_reset",
    entityType: "User",
    entityId: userId,
  });
}
