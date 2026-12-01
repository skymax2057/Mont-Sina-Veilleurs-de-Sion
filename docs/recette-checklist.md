# Checklist de recette — Veilleurs de Sion

Basée sur les **5 parcours critiques** du document 09 (plan de livraison).
À exécuter avec de vrais utilisateurs avant la mise en production.

Prérequis : `npm run dev` (ou `next start`), serveur sur http://localhost:3000,
base seedée (`docker compose up -d` + `prisma migrate dev` + `npm run db:seed`).

## Préliminaire — smoke automatisé

```bash
npm run test:smoke
```

Doit afficher `0 échoué`. Couvre : routes publiques, API publique,
redirections auth, 404, sitemap/robots/manifest.

## Parcours A — Visiteur → demande de contact

1. Page d'accueil : vérifier hero, promesse, événements, annonces.
2. `/contact` : remplir le formulaire (nom, canal, contact, demande,
   **consentement obligatoire**).
3. Critères de succès :
   - [ ] Message de confirmation neutre (« Nous vous recontacterons »)
   - [ ] Une `Person` créée en back-office (`/personnes`, statut NOUVEAU)
   - [ ] `ConsentRecord` RECONTACT + `FollowUpTask` pour l'accueillant
   - [ ] Notification reçue par Marie Accueil (`/notifications`)
   - [ ] Aucune PII dans l'audit (`/administration/audit`)
4. Sans cocher le consentement → le formulaire doit refuser.

## Parcours B — Affiche : brouillon → validation → publication

1. `/contenus/nouveau` : créer un contenu type POSTER avec image + alt text.
2. Soumettre à validation → un compte validateur (`content:publish`)
   approuve dans `/contenus/[id]`.
3. Critères :
   - [ ] Statut BROUILLON → A_VALIDER → PUBLIE visible dans la timeline
   - [ ] L'auteur reçoit une notification à chaque transition
   - [ ] Sans alt text, la publication est **bloquée**
   - [ ] Le contenu apparaît sur `/affiches` une fois publié
   - [ ] Rejet avec motif → motif visible par l'auteur

## Parcours C — Personne → fiche → interaction → prochaine action

1. `/personnes/[id]` (depuis le parcours A) : ajouter une interaction
   privée + une tâche avec échéance.
2. Critères :
   - [ ] Interaction horodatée visible dans la timeline
   - [ ] Tâche apparaît sur `/tableau-de-bord` (à venir / en retard)
   - [ ] Un utilisateur sans `people:read` reçoit « accès refusé »

## Parcours D — Événement → inscription publique

1. `/evenements/nuit-de-priere-2026` : s'inscrire (nom, email, invités,
   consentement).
2. Critères :
   - [ ] « Inscription confirmée » + compteur de places diminue
   - [ ] Inscrit visible dans `/contenus/[id]` → carte Inscriptions
   - [ ] Notification `event.registration` pour l'accueil
   - [ ] Doublon email → message « déjà inscrit »
   - [ ] Annulation back-office → statut ANNULE tracé

## Parcours E — Sécurité : MFA + rôles + audit

1. Connexion équipe (`equipe@veilleurs-de-sion.local`) :
   - [ ] 1ʳᵉ connexion → QR code MFA obligatoire (Google Authenticator…)
   - [ ] Connexions suivantes → code TOTP à chaque login
   - [ ] `/parametres/securite` : statut MFA + régénération (mot de passe requis)
2. `/administration` : créer un compte, changer des rôles → audit tracé.
3. `/administration/audit` : vérifier que les actions sensibles sont
   journalisées, **aucun export** disponible.
4. Critères :
   - [ ] Aucun accès fiche/interactions sans permission (test avec un
         compte MEMBRE : `/personnes` → accès refusé)
   - [ ] Sessions : déconnexion → routes protégées → `/connexion`

## Critères de recette globaux (doc 09)

- [ ] Zéro accès à une fiche non autorisé
- [ ] Sauvegarde restaurable (`npm run db:backup` puis restauration testée)
- [ ] Les 5 parcours ci-dessus réussis sans aide
- [ ] Design : vérifier mobile (375px) et desktop sur les pages clés
- [ ] i18n : basculer FR/EN sur les pages publiques
- [ ] Intro vidéo : joue une fois par session, skippable, fallback OK
