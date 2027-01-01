import nodemailer from "nodemailer";

/**
 * Notifications email sortantes (formulaires publics, messages, comptes).
 *
 * Le destinataire par défaut est NOTIFY_EMAIL (ou l'adresse de référence
 * du projet). L'envoi est volontairement non bloquant : si SMTP n'est pas
 * configuré ou si le serveur refuse, la fonction retourne false et l'action
 * appelante continue normalement — un email ne doit jamais faire échouer
 * un formulaire.
 *
 * Variables d'environnement :
 *   NOTIFY_EMAIL   destinataire des notifications (défaut : adresse projet)
 *   SMTP_HOST      hôte SMTP (ex. smtp.gmail.com, smtp.ovh.net)
 *   SMTP_PORT      port (défaut 587 ; 465 = TLS implicite)
 *   SMTP_SECURE    "true" force TLS implicite
 *   SMTP_USER      identifiant SMTP
 *   SMTP_PASS      mot de passe / app password
 *   SMTP_FROM      expéditeur affiché (défaut « Veilleurs de Sion »)
 */

export const DEFAULT_NOTIFY_EMAIL = "mbouloumaxyoanr.2@gmail.com";

export function getNotifyEmail(): string {
  return process.env.NOTIFY_EMAIL?.trim() || DEFAULT_NOTIFY_EMAIL;
}

/** URL publique du site, utilisée pour les liens contenus dans les emails. */
export function getSiteUrl(): string {
  return (process.env.AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

type Transporter = nodemailer.Transporter;
let cached: Transporter | null | undefined;

function getTransporter(): Transporter | null {
  if (cached !== undefined) return cached;
  const host = process.env.SMTP_HOST?.trim();
  if (!host) {
    cached = null;
    return null;
  }
  const port = Number(process.env.SMTP_PORT ?? 587) || 587;
  cached = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? "" }
      : undefined,
  });
  return cached;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export type EmailMessage = {
  to: string;
  subject: string;
  /** Titre affiché en haut du corps HTML. */
  heading: string;
  /** Lignes « Libellé : valeur » affichées dans le corps. */
  fields?: { label: string; value: string }[];
  /** Corps libre optionnel (ex. message ou code), inséré après les champs. */
  body?: string;
  /** Lien absolu ou relatif. */
  link?: { href: string; label?: string };
};

/**
 * Envoie un email à un destinataire arbitraire (ex. codes MFA).
 * Retourne true si le message est parti, false sinon (jamais d'exception).
 */
export type EmailResult = { ok: true } | { ok: false; error: string };

/**
 * Comme sendEmail mais retourne l'erreur réelle (diagnostic admin).
 * À réserver aux outils internes — ne jamais exposer le détail à un visiteur.
 */
export async function sendEmailWithResult(email: EmailMessage): Promise<EmailResult> {
  const transporter = getTransporter();
  if (!transporter) {
    return { ok: false, error: "SMTP non configuré (SMTP_HOST manquant)" };
  }

  const to = email.to.trim();
  if (!to) return { ok: false, error: "Destinataire vide" };

  const siteName = "Veilleurs de Sion";
  const subject = `[${siteName}] ${email.subject}`;
  const fields = email.fields ?? [];

  const textLines = [
    email.heading,
    "",
    ...fields.map((f) => `${f.label} : ${f.value}`),
    ...(email.body ? ["", email.body] : []),
    ...(email.link ? ["", `${email.link.label ?? "Ouvrir"} : ${email.link.href}`] : []),
  ];

  const htmlFields = fields
    .map(
      (f) =>
        `<tr><td style="padding:4px 12px 4px 0;color:#5D687A;vertical-align:top;white-space:nowrap">${escapeHtml(f.label)}</td><td style="padding:4px 0">${escapeHtml(f.value)}</td></tr>`
    )
    .join("");

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#172033">
      <div style="background:#071B4A;padding:16px 20px;border-radius:8px 8px 0 0">
        <span style="color:#F3C95B;font-weight:bold">${escapeHtml(siteName)}</span>
        <span style="color:#EEF2F8;font-size:13px;margin-left:8px">— notification du site</span>
      </div>
      <div style="border:1px solid #EEF2F8;border-top:none;padding:20px;border-radius:0 0 8px 8px">
        <h2 style="margin:0 0 12px;font-size:18px;color:#071B4A">${escapeHtml(email.heading)}</h2>
        <table style="border-collapse:collapse;font-size:14px">${htmlFields}</table>
        ${
          email.body
            ? `<div style="margin-top:14px;padding:12px;background:#F7F9FC;border-left:3px solid #D9A514;border-radius:4px;font-size:14px;white-space:pre-wrap">${escapeHtml(email.body)}</div>`
            : ""
        }
        ${
          email.link
            ? `<p style="margin-top:16px"><a href="${escapeHtml(email.link.href)}" style="color:#1E5299;font-weight:bold">${escapeHtml(email.link.label ?? "Ouvrir dans le dashboard")}</a></p>`
            : ""
        }
      </div>
    </div>`;

  try {
    await transporter.sendMail({
      // Gmail réécrit l'expéditeur avec le compte authentifié : on utilise
      // SMTP_USER comme expéditeur par défaut plutôt qu'un domaine fictif.
      from:
        process.env.SMTP_FROM?.trim() ||
        (process.env.SMTP_USER?.trim()
          ? `${siteName} <${process.env.SMTP_USER.trim()}>`
          : `${siteName} <no-reply@veilleurs-de-sion.local>`),
      to,
      subject,
      text: textLines.join("\n"),
      html,
    });
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[email] Échec d'envoi « ${email.subject} » :`, error);
    return { ok: false, error: message.slice(0, 500) };
  }
}

/** État de la configuration SMTP (sans jamais exposer les secrets). */
export function getSmtpStatus() {
  return {
    configured: Boolean(process.env.SMTP_HOST?.trim()),
    host: process.env.SMTP_HOST?.trim() || null,
    port: Number(process.env.SMTP_PORT ?? 587) || 587,
    secure: process.env.SMTP_SECURE === "true" || Number(process.env.SMTP_PORT ?? 587) === 465,
    userSet: Boolean(process.env.SMTP_USER?.trim()),
    passSet: Boolean(process.env.SMTP_PASS?.trim()),
    from:
      process.env.SMTP_FROM?.trim() ||
      (process.env.SMTP_USER?.trim()
        ? `Veilleurs de Sion <${process.env.SMTP_USER.trim()}>`
        : null),
    notifyEmail: getNotifyEmail(),
  };
}

export async function sendEmail(email: EmailMessage): Promise<boolean> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn(
      `[email] SMTP non configuré — email non envoyé : ${email.subject}`
    );
    return false;
  }

  const result = await sendEmailWithResult(email);
  return result.ok;
}

export type NotificationEmail = {
  subject: string;
  /** Titre affiché en haut du corps HTML. */
  heading: string;
  /** Lignes « Libellé : valeur » affichées dans le corps. */
  fields: { label: string; value: string }[];
  /** Corps libre optionnel (ex. message), inséré après les champs. */
  body?: string;
  /** Lien absolu ou relatif vers la fiche concernée dans le dashboard. */
  link?: { href: string; label?: string };
};

/**
 * Envoie une notification email au destinataire configuré.
 * Retourne true si le message est parti, false sinon (jamais d'exception).
 */
export async function sendNotificationEmail(
  email: NotificationEmail
): Promise<boolean> {
  return sendEmail({
    to: getNotifyEmail(),
    subject: email.subject,
    heading: email.heading,
    fields: email.fields,
    body: email.body,
    link: email.link,
  });
}
