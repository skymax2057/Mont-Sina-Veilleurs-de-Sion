import {
  sendNotificationEmail,
  getNotifyEmail,
  getSiteUrl,
} from "../lib/email";

async function main() {
  const ok = await sendNotificationEmail({
    subject: "[TEST] Vérification Brevo — Veilleurs de Sion",
    heading: "Email de test du site Veilleurs de Sion.",
    fields: [
      { label: "Date", value: new Date().toLocaleString("fr-FR") },
      { label: "Destinataire configuré", value: getNotifyEmail() },
      { label: "Site", value: getSiteUrl() },
    ],
    body: "Si vous lisez ceci, la configuration SMTP Brevo fonctionne.",
  });

  if (ok) {
    console.log(`Email de test envoyé à ${getNotifyEmail()}.`);
    process.exit(0);
  }
  console.error("Échec de l'envoi — voir l'erreur SMTP ci-dessus.");
  process.exit(1);
}

main();
