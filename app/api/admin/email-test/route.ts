import { getSessionUser, hasPermission } from "@/lib/auth/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { getSmtpStatus, sendEmailWithResult } from "@/lib/email";
import { writeAuditLog } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * Diagnostic email — réservé aux administrateurs.
 * GET  : état de la config SMTP (sans secrets).
 * POST : envoie un email de test à l'adresse de l'admin connecté
 *        et retourne l'erreur réelle en cas d'échec.
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, PERMISSIONS.USERS_MANAGE)) {
    return Response.json({ error: "Accès refusé" }, { status: 403 });
  }
  return Response.json(getSmtpStatus());
}

export async function POST() {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, PERMISSIONS.USERS_MANAGE)) {
    return Response.json({ error: "Accès refusé" }, { status: 403 });
  }

  const status = getSmtpStatus();
  if (!status.configured) {
    return Response.json({
      ok: false,
      config: status,
      error: "SMTP_HOST n'est pas configuré sur le serveur.",
    });
  }

  const to = user.email?.trim();
  if (!to) {
    return Response.json({ ok: false, error: "Votre compte n'a pas d'adresse email." });
  }

  const result = await sendEmailWithResult({
    to,
    subject: "Test d'envoi — Veilleurs de Sion",
    heading: "Email de test",
    fields: [
      { label: "Envoyé à", value: to },
      { label: "Serveur", value: `${status.host}:${status.port}` },
      { label: "Date", value: new Date().toISOString() },
    ],
    body: "Si vous lisez ceci, l'envoi SMTP fonctionne. Pensez à vérifier vos spams.",
  });

  await writeAuditLog({
    actorId: user.id,
    action: "admin.email_test",
    entityType: "User",
    entityId: user.id,
    metadata: { ok: result.ok, error: result.ok ? null : result.error },
  });

  return Response.json({ ...result, config: status });
}
