# Plan de mise en service — Église Sion / Veilleurs de Sion
**Échéance : 31 décembre 2026 · État constaté le 30 décembre 2026**

## 1. Verdict

Le site est **en ligne et techniquement sain**, mais **pas encore opérationnel** pour une ouverture pastorale le 31 décembre.

| Domaine | État vérifié | Verdict |
|---|---|---|
| Application | Next.js 15.5.29 + Prisma 6.19 + Auth.js v5, 27 commits, arbre Git propre, `HEAD = origin/master = 58d46d0` | ✅ |
| Site public | `https://veilleurs-de-sion.vercel.app` répond ; `/api/health` → `{"status":"ok","db":"up"}` | ✅ |
| Qualité code | `npm run lint` : 0 erreur ; build Vercel en ligne OK | ✅ |
| Base de données | Neon PostgreSQL 18.7, 7 migrations appliquées (dernière le 10/12) | ✅ |
| Sécurité | **PR #1 ouverte non fusionnée** (« Corrige 4 failles critiques de sécurité », 22/12) | 🔴 Bloquant |
| Comptes | 2 comptes de démonstration ; le compte équipe `mfaEnabled=false` ne peut pas se connecter ; mot de passe admin de démo par défaut | 🔴 Bloquant |
| Contenus | 100 % données de démo : 2 événements passés (13 et 22/12), 0 personne, 0 inscription, accueil « Aucun événement à venir » | 🔴 Bloquant |
| Médias / stockage | Master sans driver Vercel Blob ; écriture dans `public/` impossible sur Vercel | 🔴 Bloquant |
| Emails / cron / sauvegardes | SMTP configuré mais non vérifié en prod ; cron non planifié ; dernière sauvegarde le 01/12 (8,9 Ko), pas de restauration testée | 🟠 À sécuriser |
| Environnement local | `AUTH_URL=http://localhost:3000`, `pg_dump` absent, Prisma Windows → P1001 sur Neon, Google Fonts injoignables pour `npm run build` local | 🟠 À corriger (local uniquement) |

**Conclusion déterministe :** la mise en service du 31/12 est atteignable en ~6 h de travail encadré, à condition de traiter les 4 blocages rouges dans l'ordre ci-dessous et de respecter les portes Go/No-Go.

---

## 2. Décisions à valider avant de commencer (15 min, direction pastorale)

Décisions recommandées par défaut pour rester déterministe :

| # | Décision | Recommandation |
|---|---|---|
| D1 | Domaine | Garder `https://veilleurs-de-sion.vercel.app` pour le 31/12 ; acheter un `.org` et le brancher en janvier (aucun blocage) |
| D2 | Stockage médias | **Vercel Blob** (store public, déjà prévu par la PR #1) + `BLOB_READ_WRITE_TOKEN` ; S3/R2 uniquement si compte Cloudflare déjà actif |
| D3 | Comptes nommés | 1 administrateur (direction), 1 accueil, 1 accompagnateur, 1 validateur contenu ; MFA obligatoire pour chacun |
| D4 | Publication | Direction pastorale = seul valideur ; accueil = saisie des demandes et tâches ; aucune donnée pastorale dans les emails de masse |
| D5 | Contenu du 31/12 | 2 événements à venir (≥ 01/01/2027), 2 annonces, 1 affiche avec texte alternatif et date d'expiration, 3–5 photos autorisées |
| D6 | Destinataires notifications | Boîte de confiance de l'équipe (`NOTIFY_EMAIL`), vérifiée par un test réel |
| D7 | Politique de conservation | Archivage logique (`archivedAt`), sauvegarde quotidienne 14 jours, revue à 30 jours |

> Les 16 « Questions à valider » de `docs/05-gouvernance/10-questions-a-valider.md` restent ouvertes : elles sont à trancher par écrit **après** la mise en service, elles ne bloquent pas le 31/12 si D1–D6 sont actées.

---

## 3. Plan d'action ordonné (jour J = 30/12, J+1 = 31/12)

### Phase 0 — Gel et sauvegarde (J, 30 min)
1. **Ne pas relancer `npm run db:seed` en production** : le seed écrase les contenus de démo et réinitialise leurs dates (`prisma/seed.ts:244-290`).
2. Réaliser une sauvegarde de la base Neon **avant toute modification** :
   - `pg_dump` version **18** requis (serveur Neon 18.7). `pg_dump` est absent de ce poste et la version du conteneur local est 16.15 (incompatible) → utiliser l'export/point-in-time de la console Neon **ou** installer le client PostgreSQL 18 puis lancer `npm run db:backup`.
   - Vérifier que le fichier `.sql.gz` est non vide et contient `CREATE TABLE`.
3. Noter la liste des variables d'environnement présentes sur Vercel (noms uniquement, **jamais les valeurs**) et confirmer : `AUTH_SECRET` ≠ `MFA_SECRET_KEY`, `AUTH_URL` = URL HTTPS réelle, `NEXT_PUBLIC_SITE_URL` = idem.

**Porte de sortie :** sauvegarde datée du 30/12 vérifiée + variable `AUTH_URL` HTTPS confirmée.

### Phase 1 — Sécurité : fusionner la PR #1 et activer le stockage (J, 1 h)
La PR #1 (`origin/pr-1`, commit `bfef7fb`, preview Vercel « Ready ») corrige :
1. stockage médias (driver **Vercel Blob**, refus d'écrire dans `public/` en production),
2. redirection ouverte (`lib/safe-redirect.ts`),
3. durée de session 8 h + révocation serveur à chaque requête,
4. verrouillage brute-force par compte (5 échecs / 15 min).

Actions :
1. Fusionner `PR #1` sur `master` (GitHub : *Merge pull request*, ou local `git merge --no-ff origin/pr-1 && git push origin master`).
2. Dans Vercel → Storage → créer un **Blob** store public, copier `BLOB_READ_WRITE_TOKEN` dans les variables du projet (Production + Preview).
3. Déployer (le build installe `@vercel/blob` via `package-lock.json`).
4. Vérifier : `GET /api/health` → 200, `GET /` → 200, et **un upload réel** depuis `/medias` puis affichage sur `/galerie` (sinon No-Go).

**Porte de sortie :** PR fusionnée, upload média réussi en production, `/api/health` vert.

### Phase 2 — Comptes, mots de passe et MFA (J, 1 h)
État actuel en base : `mbouloumaxyoanr.2@gmail.com` (« Administrateur démo », `mfaEnabled=true`) et `equipe@veilleurs-de-sion.local` (« Marie Accueil », `mfaEnabled=false` → **impossible de se connecter**, `auth.ts:51`).

Actions :
1. **Rotation du mot de passe admin** avant ouverture : `npm run admin:password` (`scripts/set-password.ts`). Sur ce poste Windows, Prisma échoue avec P1001 sur le pooler Neon → exécuter le script depuis un conteneur Linux/WSL ou avec l'URL **directe** (non poolée) de Neon, ou depuis la console Neon / un poste avec `psql` 18.
2. Se connecter sur `/connexion` avec l'admin → enrôler le **TOTP** (Google/Microsoft Authenticator) et conserver les codes de récupération hors ligne.
3. Dans `/administration`, créer les comptes nommés (D3) avec mots de passe forts et rôles exacts ; **chaque compte doit faire sa première connexion MFA** avant le 31/12.
4. Désactiver (`status=DESACTIVE`) ou supprimer les comptes de démonstration restants ; vérifier qu'aucun compte actif n'a `mfaEnabled=false` :
   ```sql
   SELECT "email", "status", "mfaEnabled" FROM users;
   ```
5. Vérifier la matrice des rôles (`prisma/seed.ts:13-50`) avec la direction : qui lit les notes pastorales, qui publie, qui valide.

**Porte de sortie :** 0 compte de démo actif, 0 compte actif sans MFA, mot de passe admin roté, connexion MFA réussie pour chaque utilisateur nommé.

### Phase 3 — Contenus et médias réels (J → J+1, 2 h)
Actions :
1. **Archiver les contenus de démonstration** (back-office `/contenus` ou SQL `UPDATE contents SET status='ARCHIVE', "archivedAt"=now() WHERE slug IN (...)`) :
   `culte-dimanche-8h30`, `nuit-de-priere-2026`, `bienvenue-nouveaux-venus`, `campagne-priere-octobre`, `affiche-nuit-priere`, `brouillon-reunion-jeunes`, `a-valider-temoignage`.
2. Publier les contenus réels validés (D5) via le workflow `BROUILLON → A_VALIDER → PUBLIE` :
   - ≥ 2 événements avec `startsAt` **postérieur au 31/12/2026**, lieu, horaire, inscription activée si souhaité ;
   - 2 annonces avec date d'expiration ;
   - 1 affiche avec image + **texte alternatif obligatoire** (sinon publication bloquée).
3. Téléverser les photos autorisées via `/medias` (album `equipe` / `evenements` / `priere` / `communaute`, alt text, note de droits) et vérifier `/galerie`.
4. Vérifier les coordonnées affichées : `NEXT_PUBLIC_PHONE="+24166702905"` → `tel:+24166702905`, `NEXT_PUBLIC_WHATSAPP="+24166702905"` → `https://wa.me/24166702905` (`lib/contact-links.ts` retire les non-chiffres : OK).
5. Relire `/a-propos`, `/faq`, horaires (`Dimanche 8h30`, `Mercredi 18h30`, `Temple Sion, Cotonou`) et les textes FR/EN.

**Porte de sortie :** page d'accueil affiche au moins 1 événement à venir, aucune donnée de démo visible, 0 image sans alt text.

### Phase 4 — Emails, cron, sauvegardes, monitoring (J+1, 1 h)
1. **SMTP** : `SMTP_HOST=smtp.gmail.com`, `NOTIFY_EMAIL` = boîte de confiance (D6). Tester par un vrai envoi depuis `/contact` en production avec une adresse de test, puis **supprimer la fiche `Person` et la tâche de test** créées (et l'inscription si test événement). Le fichier `logs-11802067-...csv` (21/12) montre des lignes « Erreur » et « Envoyé » pour un même message : ne considérer SMTP comme bon qu'après réception effective.
2. **Cron quotidien** : appeler `GET https://veilleurs-de-sion.vercel.app/api/cron/archive-expired` avec `Authorization: Bearer $CRON_SECRET` une fois par jour (cron-job.org, GitHub Actions ou Vercel Cron). Tester manuellement une fois → réponse `{"archived":N,"checked":N}`.
3. **Sauvegardes quotidiennes** : planifier l'export Neon (ou `npm run db:backup` avec `pg_dump` 18) vers un stockage **hors du poste local**, rétention 14 jours ; **tester une restauration sur une base de staging** avant d'ouvrir.
4. **Monitoring** : sonde externe toutes les 5 min sur `/api/health` avec alerte email/SMS vers le responsable technique.

**Porte de sortie :** email de test reçu, cron testé, restauration réussie sur staging, alerte de monitoring confirmée.

### Phase 5 — Recette Go/No-Go (J+1, 1 h)
1. Smoke automatisé contre la production :
   ```powershell
   $env:BASE_URL="https://veilleurs-de-sion.vercel.app"; npm run test:smoke
   # Attendu : 23 réussis, 0 échoué
   ```
2. Parcours critiques (`docs/recette-checklist.md`) : contact → fiche `Person` + consentement + tâche + notification ; affiche → validation → publication ; événement → inscription → annulation ; MFA + refus d'accès sans permission ; audit sans PII.
   > **Ne jamais lancer `scripts/e2e.ts` ni `scripts/test-forms-email.mjs` en production** : ils créent des comptes/données de test et `test-forms-email.mjs` forge un ticket MFA avec `AUTH_SECRET` et des identifiants codés en dur. Les réserver à un environnement de staging.
3. Contrôles visuels : mobile 375 px + desktop sur `/`, `/contact`, `/galerie`, `/evenements`, `/connexion` ; mode jour/nuit ; FR/EN ; PWA installable et lecture hors-ligne.
4. Sécurité : vérifier les en-têtes (`CSP`, `X-Frame-Options: DENY`, `nosniff`), `/robots.txt` qui exclut `/api/`, `/connexion` et le back-office, `/sitemap.xml` sans contenu expiré, et la redirection des routes protégées vers `/connexion`.

**Porte de sortie :** 0 échec smoke, 5 parcours validés, 0 régression visuelle.

### Phase 6 — Ouverture et passation (31/12)
1. Annoncer l'URL officielle aux fidèles (bouton WhatsApp / affiches / bulletin).
2. Remettre les accès **individuellement et par canal sûr** (jamais un mot de passe partagé dans un groupe), avec le guide d'une page par rôle.
3. Fixer une revue à 30 jours ( janvier ) : permissions réelles, quotas, spam, retours d'utilisateurs, 16 questions de gouvernance.

---

## 4. Points d'attention spécifiques à ce poste

| Symptôme | Cause confirmée | Contournement |
|---|---|---|
| `npx prisma migrate status` → `P1001` sur Neon | Prisma sur Windows n'atteint pas le pooler (DNS/IPv6/TLS) ; `psql` depuis `synapse_postgres` fonctionne | Utiliser l'URL **directe** Neon, ou WSL/conteneur Linux pour les scripts Prisma ; `/api/health` en production est vert |
| `npm run build` local échoue sur `Fraunces`/`Manrope` | `fonts.googleapis.com` injoignable depuis ce poste | Build sur Vercel (déjà OK) ; ne pas modifier `next/font` |
| `npm run db:backup` échoue | `pg_dump` absent ; serveur Neon 18.7 vs `pg_dump` 16.15 local | Installer `pg_dump` 18 ou utiliser la console Neon |
| `docker-compose.yml` mappe `5433:5432`, README indique `5432` | Incohérence de doc ; le conteneur `synapse_postgres` occupe déjà `5432` | Ne pas démarrer le compose local pendant les opérations sur Neon |
| `.env` local contient la DB et le SMTP de production | Risque de fuite / d'exécution accidentelle | Ne jamais committer `.env` ; le séparer des `.env` de staging |

---

## 5. Critères de réussite (« Go » du 31 décembre)

- [ ] PR #1 fusionnée sur `master` et déployée ; upload média OK en production.
- [ ] `AUTH_URL` et `NEXT_PUBLIC_SITE_URL` pointent vers l'URL HTTPS publique ; `AUTH_SECRET` ≠ `MFA_SECRET_KEY`.
- [ ] 0 compte de démo actif ; 100 % des comptes actifs ont MFA activé ; mot de passe admin roté.
- [ ] Page d'accueil : au moins 1 événement à venir ; 0 contenu de démo visible ; images avec alt text.
- [ ] Formulaire de contact + notification email réellement reçus ; cron actif ; sauvegarde du 30/12 + restauration testée.
- [ ] `npm run test:smoke` sur l'URL publique : 0 échec ; 5 parcours critiques validés.
- [ ] Monitoring `/api/health` actif avec alerte.

**Si un seul des 4 blocages rouges (Phases 1–3) reste ouvert le 31 décembre à 17 h : No-Go pour l'ouverture pastorale, publier une page « site en préparation » et reporter l'annonce.**
