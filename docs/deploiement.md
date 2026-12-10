# Déploiement production — Veilleurs de Sion

Stack : **Vercel** (Next.js) + **Neon** (PostgreSQL) + **Cloudflare R2** (médias S3).
Le site est une PWA : une fois déployé en HTTPS, il est installable sur mobile
et lit les contenus publics hors-ligne.

## 1. Base de données — Neon

1. Créer un compte sur https://neon.tech → **New Project** (région la plus proche).
2. Copier la **connection string** (format `postgresql://...@...neon.tech/...`).
3. Dans le projet, à la racine, avec la variable d'environnement définie :

   ```bash
   # Windows PowerShell
   $env:DATABASE_URL="postgresql://..."
   npx prisma migrate deploy
   npm run db:seed   # crée l'admin de démonstration
   ```

   > Astuce : Neon fournit aussi une URL « direct » (non poolée) pour les
   > migrations. `DATABASE_URL` dans `.env` doit pointer vers l'URL **poolée**
   > pour l'app ; pour `migrate deploy`, l'URL directe est préférable.

## 2. Stockage médias — Cloudflare R2

1. https://dash.cloudflare.com → **R2** → **Create bucket** (`veilleurs-media`).
2. **Manage R2 API Tokens** → Create token → permission *Object Read & Write*,
   scopé au bucket → copier Access Key ID + Secret.
3. Rendre le bucket public : bucket → **Settings** → *Public access* →
   permettre l'accès public, ou brancher un domaine/CDN. Noter l'URL publique.

## 3. Déploiement — Vercel

1. https://vercel.com → **Add New → Project** → importer le repo GitHub
   `skymax2057/Mont-Sina-Veilleurs-de-Sion` (branche `master`).
2. Variables d'environnement (Project → Settings → Environment Variables) :

   | Variable | Valeur |
   |---|---|
   | `DATABASE_URL` | URL Neon **poolée** |
   | `AUTH_SECRET` | `openssl rand -base64 32` |
   | `MFA_SECRET_KEY` | `openssl rand -base64 32` (distinct d'AUTH_SECRET) |
   | `AUTH_URL` | `https://<projet>.vercel.app` (puis le domaine final) |
   | `NEXT_PUBLIC_SITE_URL` | idem `AUTH_URL` (QR codes affiches) |
   | `S3_BUCKET` | `veilleurs-media` |
   | `S3_REGION` | `auto` |
   | `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | token R2 |
   | `S3_ENDPOINT` | `https://<account-id>.r2.cloudflarestorage.com` |
   | `S3_PUBLIC_URL` | URL publique du bucket R2 |
   | `NEXT_PUBLIC_PHONE` | `+XXX…` (optionnel, page Contact) |
   | `NEXT_PUBLIC_WHATSAPP` | `XXX…` sans `+` (optionnel) |
   | `NOTIFY_EMAIL` / `SMTP_*` | emails formulaires (optionnel) |
   | `CRON_SECRET` | secret pour `/api/cron/archive-expired` |

3. **Deploy** — le build tourne `prisma generate` via `postinstall`.
4. Après le premier déploiement : mettre à jour `AUTH_URL` et
   `NEXT_PUBLIC_SITE_URL` avec l'URL Vercel réelle → **Redeploy**.

## 4. Domaine (plus tard)

Acheter un `.org`/`.com` (OVH, Namecheap, Cloudflare…) puis
Vercel → Project → **Settings → Domains** → ajouter le domaine et
suivre les instructions DNS. Mettre à jour `AUTH_URL` +
`NEXT_PUBLIC_SITE_URL` en conséquence.

## 5. Après déploiement

- Se connecter avec l'admin seedé → **première connexion = configuration MFA**
  (QR code à scanner avec Google Authenticator / Microsoft Authenticator).
- Tester : `/medias` (upload d'une photo + album) → visible sur `/galerie`.
- Archivage automatique : planifier un appel quotidien à
  `GET /api/cron/archive-expired` avec header `Authorization: Bearer <CRON_SECRET>`
  (cron-job.org, GitHub Actions ou Vercel Cron).
- PWA : sur mobile, ouvrir le site → installer via le navigateur ;
  les pages publiques restent lisibles hors-ligne.

## Notes

- **Ne jamais** commit `.env` — il est dans `.gitignore`.
- `SEED_ADMIN_*` ne sert qu'au seed local, pas besoin sur Vercel.
- Sauvegarde : `npm run db:backup` fonctionne aussi contre Neon
  (nécessite `pg_dump` local).
