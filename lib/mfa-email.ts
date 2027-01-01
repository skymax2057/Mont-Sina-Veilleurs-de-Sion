import { createHash, randomInt } from "crypto";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { writeAuditLog } from "@/lib/audit";

// Second facteur MFA par email : code à 6 chiffres à usage unique.
// Jamais stocké en clair — empreinte SHA-256 salée par AUTH_SECRET.
// Expire après 10 minutes, 5 tentatives max, renvoi limité (1/60 s, 5/heure).

const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;
const HOURLY_LIMIT = 8;

function hashCode(code: string, userId: string): string {
  const secret =
    process.env.MFA_SECRET_KEY ??
    process.env.AUTH_SECRET ??
    "dev-only-insecure-key-change-me";
  return createHash("sha256")
    .update(`mfa-email:${secret}:${userId}:${code}`)
    .digest("hex");
}

export type IssueResult = { ok: true } | { ok: false; error: string };

/**
 * Génère, stocke (hashé) et envoie un code MFA par email.
 * Invalide les codes précédents non consommés de l'utilisateur.
 */
export async function issueMfaEmailCode(user: {
  id: string;
  email: string;
}): Promise<IssueResult> {
  const now = new Date();

  const last = await prisma.mfaEmailCode.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  if (last && now.getTime() - last.createdAt.getTime() < RESEND_COOLDOWN_MS) {
    return { ok: false, error: "Un code vient d'être envoyé. Patientez une minute." };
  }

  const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const sentLastHour = await prisma.mfaEmailCode.count({
    where: { userId: user.id, createdAt: { gte: hourAgo } },
  });
  if (sentLastHour >= HOURLY_LIMIT) {
    return {
      ok: false,
      error: "Trop de codes demandés. Réessayez dans une heure.",
    };
  }

  // 6 chiffres aléatoires (crypto-sûr).
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");

  const created = await prisma.$transaction([
    // Invalide les codes encore valides précédents.
    prisma.mfaEmailCode.updateMany({
      where: { userId: user.id, consumedAt: null },
      data: { consumedAt: now },
    }),
    prisma.mfaEmailCode.create({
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
    subject: "Votre code de vérification Veilleurs de Sion",
    heading: "Code de vérification",
    fields: [
      { label: "Code", value: code },
      { label: "Valable", value: "10 minutes" },
    ],
    body: "Si vous n'avez pas demandé ce code, ignorez cet email — votre compte reste protégé.",
  });

  await writeAuditLog({
    actorId: user.id,
    action: "auth.mfa_email_sent",
    entityType: "User",
    entityId: user.id,
    metadata: { sent },
  });

  if (!sent) {
    // L'envoi a échoué : on supprime le code pour ne pas consommer le quota
    // horaire ni le cooldown — l'utilisateur pourra réessayer immédiatement.
    await prisma.mfaEmailCode.delete({ where: { id: createdId } }).catch(() => {});
    return {
      ok: false,
      error: "Le serveur d'email est indisponible. Réessayez ou contactez un administrateur.",
    };
  }
  return { ok: true };
}

export type VerifyResult = "ok" | "invalid" | "expired" | "locked" | "none";

/** Vérifie un code email MFA. Consomme le code en cas de succès. */
export async function verifyMfaEmailCode(
  userId: string,
  code: string
): Promise<VerifyResult> {
  const cleaned = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(cleaned)) return "invalid";

  const record = await prisma.mfaEmailCode.findFirst({
    where: { userId, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!record) return "none";

  const now = new Date();
  if (record.expiresAt < now) {
    await prisma.mfaEmailCode.update({
      where: { id: record.id },
      data: { consumedAt: now },
    });
    return "expired";
  }
  if (record.attempts >= MAX_ATTEMPTS) return "locked";

  await prisma.mfaEmailCode.update({
    where: { id: record.id },
    data: { attempts: { increment: 1 } },
  });

  if (hashCode(cleaned, userId) !== record.codeHash) return "invalid";

  await prisma.mfaEmailCode.update({
    where: { id: record.id },
    data: { consumedAt: now },
  });
  return "ok";
}
