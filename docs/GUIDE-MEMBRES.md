# Guide de prise en main — Équipe des Veilleurs de Sion

**Plateforme :** https://veilleurs-de-sion.vercel.app

Ce guide est destiné à chaque membre de l'équipe. Chaque personne reçoit
**individuellement** son email et son mot de passe — ne partagez jamais
vos identifiants, même entre vous.

---

## 1. Première connexion (obligatoire, ~3 minutes)

1. Ouvrez https://veilleurs-de-sion.vercel.app/connexion
2. Saisissez votre **email** et votre **mot de passe** (attention à la
   saisie : utilisez le copier-coller si possible, certains caractères
   spéciaux dépendent du clavier).
3. L'écran « Activez la double authentification » vous propose
   **deux méthodes — choisissez celle qui vous convient** :

   **Option A — Code par email** (recommandé, sans application)
   - Touchez **« Code par email »**, puis **« Recevoir mon code par
     email »**
   - Un **code à 6 chiffres** arrive dans votre boîte mail (valable
     10 minutes — vérifiez les spams)
   - Saisissez-le sur le site → **vous êtes connecté**

   **Option B — Application d'authentification**
   - Touchez **« Application d'authentification »** : un **QR code**
     s'affiche
   - Sur votre téléphone, ouvrez **Google Authenticator** (ou
     Microsoft Authenticator, Authy…)
   - Scannez le QR code affiché à l'écran
   - L'application affiche un **code à 6 chiffres** qui change toutes
     les 30 secondes
   - Saisissez ce code sur le site → **vous êtes connecté**

> ⚠️ **Important** : si vous possédez déjà une ancienne entrée
> « Veilleurs de Sion » dans votre application d'authentification,
> **supprimez-la** avant de scanner le nouveau QR — le code doit
> correspondre à la nouvelle clé.

## 2. Connexions suivantes

- Allez sur `/connexion`, saisissez email + mot de passe, puis le
  **code à 6 chiffres** selon votre méthode :
  - **Email** : touchez « Recevoir mon code par email » puis saisissez
    le code reçu (valable 10 minutes)
  - **Application** : saisissez le code affiché (qui change toutes les
    30 s — utilisez toujours le plus récent)
- **5 échecs = blocage 15 minutes.** En cas de blocage, attendez ou
  demandez à l'administrateur de réinitialiser.
- Pour changer votre mot de passe ou régénérer la double
  authentification : menu → **Paramètres → Sécurité**.

## 3. Ce que vous pouvez faire selon votre rôle

### 🍞 Accueillant (guichet)
- **Personnes** : créer et consulter les fiches, qualifier les demandes
  de contact (une tâche vous est automatiquement assignée sous 48 h).
- **Interactions** : consigner appels, visites, messages.
- **Tâches** : créer, assigner, suivre les prochaines actions.
- **Inscriptions** : voir et gérer les inscrits aux événements.
- **Notifications** : tout ce qui concerne l'accueil.

### 🤝 Accompagnateur
- Tout ce que fait l'accueillant, **plus** le suivi des personnes
  accompagnées au quotidien (interactions, tâches, relances).

### ✍️ Responsable de ministère
- **Contenus** : rédiger annonces, événements et affiches.
- **Médias** : importer les visuels (avec texte alternatif obligatoire
  pour publier).
- Le contenu est créé en **brouillon**, puis **soumis à validation** —
  il n'apparaît sur le site qu'après approbation.

### 🛡️ Administrateur
- Tout, sauf les paramètres généraux : validation/publication des
  contenus, gestion des comptes et des rôles, journal d'audit.

### ⛪ Direction pastorale
- **Tout**, y compris les paramètres — c'est l'autorité de validation
  ultime.

## 4. Repères rapides

| Besoin | Où aller |
|---|---|
| Tableau de bord (tâches du jour) | `/tableau-de-bord` |
| Nouvelles personnes / demandes | `/personnes` |
| Rédiger un contenu | `/contenus/nouveau` |
| Importer une photo/affiche | `/medias` |
| Voir le site public | https://veilleurs-de-sion.vercel.app |
| Problème de connexion | contacter l'administrateur |

## 5. Règles d'or

- **Jamais** de mot de passe ou de code MFA partagé — même par message.
- Les fiches personnes contiennent des données sensibles : ne les
  consultez que dans le cadre de votre service.
- Signalez toute suspicion de compte compromis à l'administrateur
  **immédiatement**.
