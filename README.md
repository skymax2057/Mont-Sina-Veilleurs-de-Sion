# Veilleurs de Sion

Portail web de la communauté de l'Église Mont-Sinaï (C.I.M.P) : vitrine
publique, annonces, événements et suivi pastoral confidentiel.

> Promesse produit : **Accueillir. Informer. Relier. Accompagner.**

## Stack

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS v4 + composants style shadcn/ui
- Prisma + PostgreSQL
- Auth.js (NextAuth v5) — sessions JWT, provider Credentials
- Zod — validation des entrées
- Interface en français

## Démarrage local

### 1. Prérequis

- Node.js 20+
- PostgreSQL local (ou une base hébergée)

### 2. Installation

```bash
npm install
cp .env.example .env
# Éditez .env : DATABASE_URL, AUTH_SECRET, MFA_SECRET_KEY
# (openssl rand -base64 32 pour chacun)
```

### 3. Base de données (Docker)

```bash
docker compose up -d        # PostgreSQL 16 sur localhost:5432
docker compose ps           # attendre "healthy"
npx prisma migrate dev      # appliquer les migrations
npm run db:seed             # rôles, permissions, admin démo
```

Réinitialiser la base : `docker compose down -v && docker compose up -d`
puis relancer `migrate dev` + `db:seed`.

### 4. Lancement

```bash
npm run dev
```

- Site public : http://localhost:3000
- Connexion équipe : http://localhost:3000/connexion
- Admin démo : `admin@veilleurs-de-sion.local` / `Veilleurs2026!`
  (configurable via `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`)

### Double authentification (MFA/TOTP)

La MFA est **obligatoire** pour tous les comptes. Au premier login, après le
mot de passe, l'utilisateur scanne un QR code avec une application
d'authentification (Google Authenticator, Microsoft Authenticator, Authy…) et
saisit le code à 6 chiffres. Aux connexions suivantes : email + mot de passe +
code TOTP.

- Secrets stockés **chiffrés** en base (AES-256-GCM, clé `MFA_SECRET_KEY`)
- Tickets MFA signés HMAC (10 min, 5 tentatives max)
- Pas de session Auth.js sans `mfaEnabled` — impossible de contourner
- `/parametres/securite` : statut MFA + régénération du secret (mot de passe requis)

## Structure

```
app/
  (public)/          # site vitrine : accueil, contact, événements
  (auth)/connexion/  # page de connexion
  (dashboard)/       # espace équipe : tableau-de-bord, personnes,
                     # contenus, administration
  api/auth/          # routes Auth.js
components/
  ui/                # Button, Card, Badge, Input, Label, Textarea
  shared/            # header, footer
lib/
  prisma.ts          # client Prisma singleton
  permissions.ts     # codes de permissions et rôles (source de vérité)
  auth/permissions.ts# helpers serveur (getSessionUser, requirePermission)
  audit.ts           # journal d'audit append-only
  validations/       # schémas Zod
prisma/
  schema.prisma      # 14 entités du graphe de connaissances
  seed.ts            # 7 rôles + matrice + admin de démo
types/               # augmentation next-auth (rôles, permissions)
```

## Règles non négociables

- **Autorisation côté serveur** : `requirePermission()` sur chaque page
  protégée ; le masquage UI n'est qu'un confort, jamais une protection.
- **Archivage** : `Person`, `Content`, `MediaAsset` utilisent `archivedAt` —
  pas de suppression dure.
- **Audit append-only** : `AuditLog` n'est jamais mis à jour ni supprimé ;
  les métadonnées ne contiennent pas de données personnelles.
- **Consentement** : le formulaire public exige un accord explicite et
  journalise uniquement des métadonnées minimales.
- **Confidentialité** : aucune donnée pastorale sensible dans les
  notifications, emails ou traces d'observabilité.

## Scripts utiles

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run lint` | ESLint |
| `npx prisma studio` | Inspection de la base |
| `npm run db:seed` | Rôles + permissions + admin démo |
| `npm run test:smoke` | Recette automatisée (routes, API, auth) |
| `npm run db:backup` | Dump PostgreSQL compressé dans `backups/` |

### Sauvegarde & restauration

```bash
npm run db:backup   # → backups/veilleurs-YYYYMMDD-HHmm.sql.gz (rétention 14 j)
# Restauration :
gunzip -c backups/veilleurs-XXX.sql.gz | docker compose exec -T db psql -U postgres -d veilleurs_de_sion
```

### Stockage S3 (production)

Par défaut les médias uploadés vont dans `public/uploads/` (gitignoré).
Pour un stockage objet, renseignez `S3_BUCKET`, `S3_REGION`,
`S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` et `S3_PUBLIC_URL`
(détails dans `.env.example`). Compatible AWS S3, Cloudflare R2, MinIO.

### Cron d'archivage

`GET /api/cron/archive-expired` (header `Authorization: Bearer $CRON_SECRET`)
archive les contenus expirés. À planifier quotidiennement
(Vercel Cron, Task Scheduler…).

### PWA & SEO

- `app/manifest.ts` + `public/sw.js` : installable, hors-ligne léger.
- `sitemap.xml` / `robots.txt` générés automatiquement ; les contenus
  expirés sont exclus du sitemap.
- Recette des 5 parcours critiques : `docs/recette-checklist.md`.

## Feuille de route

Voir `../docs/` : vision, backlog US-01→US-15, modèle de données, charte UI,
questions à valider. Le MVP couvre l'accueil public, les contenus validés,
les fiches personnes protégées et le suivi pastoral.
