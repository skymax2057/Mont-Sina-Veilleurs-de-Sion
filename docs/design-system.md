# Design system — Veilleurs de Sion

Direction : **workspace éditorial premium**. Le site conserve la palette Sion (bleu nuit structurel, or premium) et une identité pastorale chaleureuse, sans imiter les couleurs ou logos des références externes.

## Fondations

- Tokens Tailwind dans `app/globals.css` : navy/or, encre, surfaces, succès et danger.
- Surfaces sémantiques ajoutées pour préparer le futur thème jour/nuit : `surface`, `surface-muted`, `surface-subtle`, `border`, `foreground`, `muted-foreground`.
- Le thème sombre n’est pas encore activé : il sera livré dans une phase séparée après validation du workspace, avec script anti-flash et `prefers-color-scheme`.
- Toutes les animations existantes et nouvelles respectent `prefers-reduced-motion`.

## Composants partagés

- `components/ui/*` : Button, Card, Badge, Input, Textarea, Label, Select.
- `components/shared/page-header.tsx` : titre, description et actions homogènes.
- `components/shared/empty-state.tsx` : état vide accessible avec icône et action optionnelle.
- `components/shared/status-message.tsx` : messages succès/erreur/info avec `role` approprié.
- `components/shared/content-card.tsx` : carte publique commune annonces/événements/affiches, ratio 16:9 stable, titre multi-lignes et lien “Lire la suite”.
- `components/shared/mobile-nav.tsx` : menu mobile accessible (Échap, focus trap léger, scroll lock, fermeture au changement de route).
- `components/shared/file-dropzone.tsx` : dépôt/sélection d’image avec aperçu local et validation immédiate.

## Workspace équipe

- `components/dashboard/dashboard-shell.tsx` : shell responsive.
  - Desktop : sidebar persistante `lg+`, regroupée par domaine, état actif via `usePathname`, zone profil/sécurité/déconnexion en bas.
  - La sidebar peut être réduite ; la préférence est stockée dans `localStorage` sous `veilleurs-sidebar-collapsed` (UI uniquement, aucune donnée sensible).
  - Mobile : en-tête compact + tiroir accessible contenant uniquement les entrées autorisées.
- `components/dashboard/stat-card.tsx` : indicateur de synthèse.
- `components/dashboard/progress-card.tsx` : progression avec `role="progressbar"`, réservée aux métriques existantes.
- Les entrées de navigation sont filtrées côté serveur dans `app/(dashboard)/layout.tsx` à partir des permissions ; `requirePermission` reste la protection réelle.

## Upload média

- Endpoint : `POST /api/media/upload`.
- Authentification/session requise + permission `media:write` vérifiée côté serveur.
- Mutualisation : `lib/media-upload.ts` contient la validation et la persistance communes avec `uploadMediaAction`.
- Limites inchangées : JPEG/PNG/WebP, 5 Mo max, alt text obligatoire, note de droits optionnelle, audit `media.uploaded`.
- Le client utilise `XMLHttpRequest.upload.onprogress` pour afficher une progression réseau réelle ; aucune progression n’est simulée.
- `components/shared/content-form.tsx` envoie le visuel avant de soumettre le contenu, puis renseigne `coverMediaId`.

## Responsive et accessibilité

- Cible : aucune perte de contenu principal entre 320 px et 1440 px.
- Listes Personnes/Contenus : tableau desktop `md+`, cartes mobiles `<md`.
- Tables Administration/Audit : conteneur `overflow-x-auto` avec `min-w` explicite.
- Focus visible `ring-brand-gold-500`, cibles tactiles ≥ 40 px, labels associés, `aria-current`, `aria-expanded`, `aria-live` sur la progression.
- Images : `next/image` avec `alt` métier existant ; les aperçus upload locaux utilisent un `alt` vide car le fichier n’est pas encore du contenu publié.

## Pages publiques

- Header : logo officiel, navy/or, sélecteur FR/EN, CTA contact, menu mobile incluant connexion.
- Cartes publiques harmonisées via `ContentCard` ; les pages conservent leurs routes, SEO, contenus Prisma et formulaires existants.
- Le mode jour/nuit reste à implémenter dans une phase dédiée.
