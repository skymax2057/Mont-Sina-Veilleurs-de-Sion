# Notifications email

Le site envoie des emails de notification via SMTP (nodemailer) pour les
événements suivants :

- **Formulaire de contact public** — nom, canal, coordonnées, sujet,
  préférence de rappel, consentement newsletter.
- **Inscription à un événement** — événement, date, participant, email,
  téléphone, invités, message éventuel, lien vers les inscriptions.
- **Message interne** — expéditeur, destinataire, objet et corps du message.
- **Création de compte utilisateur** — nom affiché et email du nouveau
  compte (équivalent des « invitations » : aucun flux d'invitation par
  email n'existe, le compte est créé avec un mot de passe par un admin).

## Destinataire

Par défaut, toutes les notifications sont envoyées à
`mbouloumaxyoanr.2@gmail.com`. Plusieurs destinataires sont possibles
(séparés par des virgules) :

```env
NOTIFY_EMAIL="mbouloumaxyoanr.2@gmail.com,natachambadinga88@gmail.com,mbouloumaxrob.5@gmail.com"
```

## Configuration SMTP

L'envoi est **inactif tant que `SMTP_HOST` n'est pas défini** : les
formulaires continuent de fonctionner et les notifications in-app
(`/notifications`) restent créées normalement. Un échec d'envoi ne fait
jamais échouer l'action appelante.

Exemple Gmail (nécessite un « mot de passe d'application » généré dans
les paramètres de sécurité Google, la vérification en 2 étapes doit être
active) :

```env
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="votre-compte@gmail.com"
SMTP_PASS="xxxx xxxx xxxx xxxx"
SMTP_FROM="Veilleurs de Sion <votre-compte@gmail.com>"
```

Autres fournisseurs compatibles : OVH (`ssl0.ovh.net:465`), Brevo,
Resend SMTP, etc. — mêmes variables.

## Implémentation

- `lib/email.ts` — transporteur mutualisé, `sendNotificationEmail()`,
  templates HTML/texte aux couleurs de la charte.
- Points d'appel : `app/(public)/actions.ts`,
  `app/(public)/evenements/registration-actions.ts`,
  `app/(dashboard)/messages/actions.ts`,
  `app/(dashboard)/administration/actions.ts`.

## Confidentialité

Les emails contiennent des données personnelles (c'est leur objet :
transmettre les formulaires au responsable). Le corps des messages
internes est inclus tel quel — vérifier que le destinataire SMTP est
bien la boîte de confiance prévue avant de activer l'envoi.
