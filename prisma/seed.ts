import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { PERMISSIONS, ROLES, ROLE_LABELS, type RoleCode } from "../lib/permissions";

const prisma = new PrismaClient();

const ALL_PERMISSIONS = Object.values(PERMISSIONS);

/**
 * Matrice des permissions par rôle — base de travail issue du graphe de
 * connaissances. À valider par la direction pastorale (doc 10, Q1).
 */
const ROLE_PERMISSIONS: Record<RoleCode, string[]> = {
  [ROLES.VISITEUR]: [],
  [ROLES.MEMBRE]: [PERMISSIONS.CONTENT_READ],
  [ROLES.ACCUEILLANT]: [
    PERMISSIONS.PEOPLE_READ,
    PERMISSIONS.PEOPLE_WRITE,
    PERMISSIONS.INTERACTIONS_WRITE,
    PERMISSIONS.TASKS_READ,
    PERMISSIONS.TASKS_WRITE,
    PERMISSIONS.NOTIFICATIONS_READ,
    PERMISSIONS.REGISTRATIONS_READ,
    PERMISSIONS.REGISTRATIONS_WRITE,
  ],
  [ROLES.ACCOMPAGNATEUR]: [
    PERMISSIONS.PEOPLE_READ,
    PERMISSIONS.PEOPLE_WRITE,
    PERMISSIONS.INTERACTIONS_WRITE,
    PERMISSIONS.TASKS_READ,
    PERMISSIONS.TASKS_WRITE,
    PERMISSIONS.NOTIFICATIONS_READ,
    PERMISSIONS.REGISTRATIONS_READ,
    PERMISSIONS.REGISTRATIONS_WRITE,
  ],
  [ROLES.RESPONSABLE_MINISTERE]: [
    PERMISSIONS.CONTENT_READ,
    PERMISSIONS.CONTENT_WRITE,
    PERMISSIONS.CONTENT_SUBMIT,
    PERMISSIONS.MEDIA_WRITE,
    PERMISSIONS.PEOPLE_READ,
    PERMISSIONS.TASKS_READ,
    PERMISSIONS.NOTIFICATIONS_READ,
    PERMISSIONS.REGISTRATIONS_READ,
  ],
  [ROLES.ADMINISTRATEUR]: ALL_PERMISSIONS.filter(
    (p) => p !== PERMISSIONS.SETTINGS_MANAGE
  ),
  [ROLES.DIRECTION_PASTORALE]: ALL_PERMISSIONS,
};

async function main() {
  // 1. Permissions
  for (const code of ALL_PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code },
      update: {},
      create: { code },
    });
  }

  // 2. Rôles + matrice
  const roleIds = new Map<RoleCode, string>();
  for (const code of Object.values(ROLES)) {
    const role = await prisma.role.upsert({
      where: { code },
      update: { label: ROLE_LABELS[code] },
      create: { code, label: ROLE_LABELS[code] },
    });
    roleIds.set(code, role.id);

    for (const permCode of ROLE_PERMISSIONS[code]) {
      const permission = await prisma.permission.findUniqueOrThrow({
        where: { code: permCode },
      });
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: { roleId: role.id, permissionId: permission.id },
      });
    }
  }

  // 3. Administrateur de démo
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@veilleurs-de-sion.local";
  const adminPassword =
    process.env.SEED_ADMIN_PASSWORD ?? "Veilleurs2026!";
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash,
      displayName: "Administrateur démo",
      status: "ACTIF",
    },
  });

  const adminRoleId = roleIds.get(ROLES.ADMINISTRATEUR)!;
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: admin.id, roleId: adminRoleId } },
    update: {},
    create: { userId: admin.id, roleId: adminRoleId },
  });

  // 3b. Utilisateur équipe démo (accueil + accompagnement pastoral)
  const equipeEmail = process.env.SEED_EQUIPE_EMAIL ?? "equipe@veilleurs-de-sion.local";
  const equipePassword = process.env.SEED_EQUIPE_PASSWORD ?? "Equipe2026!";
  const equipeHash = await bcrypt.hash(equipePassword, 12);
  const equipe = await prisma.user.upsert({
    where: { email: equipeEmail },
    update: {},
    create: {
      email: equipeEmail,
      passwordHash: equipeHash,
      displayName: "Marie Accueil",
      status: "ACTIF",
    },
  });
  for (const roleCode of [ROLES.ACCUEILLANT, ROLES.ACCOMPAGNATEUR]) {
    const roleId = roleIds.get(roleCode)!;
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: equipe.id, roleId } },
      update: {},
      create: { userId: equipe.id, roleId },
    });
  }

  // 3c. Médiathèque : les visuels publics référencés par les contenus
  const mediaSeeds = [
    { storageKey: "images/evenement-communaute.jpg", mimeType: "image/jpeg", sizeBytes: 0, altText: "Communauté réunie lors d'un événement", file: "evenement-communaute.jpg" },
    { storageKey: "images/annonce-lumiere.jpg", mimeType: "image/jpeg", sizeBytes: 0, altText: "Lumière et accueil dans la communauté", file: "annonce-lumiere.jpg" },
    { storageKey: "images/priere-espoir.jpg", mimeType: "image/jpeg", sizeBytes: 0, altText: "Moment de prière et d'espérance", file: "priere-espoir.jpg" },
    { storageKey: "images/hero-accueil.jpg", mimeType: "image/jpeg", sizeBytes: 0, altText: "Accueil chaleureux à l'Église Sion", file: "hero-accueil.jpg" },
    { storageKey: "images/empty-state-dove.png", mimeType: "image/png", sizeBytes: 0, altText: "Colombe, symbole de paix et d'accueil", file: "empty-state-dove.png" },
  ];
  const mediaIds = new Map<string, string>();
  for (const m of mediaSeeds) {
    const media = await prisma.mediaAsset.upsert({
      where: { storageKey: m.storageKey },
      update: { altText: m.altText },
      create: {
        storageKey: m.storageKey,
        mimeType: m.mimeType,
        sizeBytes: m.sizeBytes,
        altText: m.altText,
        copyrightNote: "Banque d'images Sion",
        uploadedById: admin.id,
      },
    });
    mediaIds.set(m.file, media.id);
  }

  // 4. Contenus publics de démonstration (idempotent via slug)
  const now = new Date();
  const inDays = (n: number) => new Date(now.getTime() + n * 86_400_000);

  const demoContents = [
    {
      slug: "culte-dimanche-8h30",
      type: "EVENEMENT" as const,
      title: "Culte du dimanche",
      summary: "Le culte principal de la communauté, ouvert à tous.",
      body: "Rejoignez-nous pour le culte du dimanche matin. Louange, enseignement biblique et moment de communion fraternelle.",
      publishedAt: inDays(-10),
      expiresAt: null,
      archivedAt: null,
      status: "PUBLIE" as const,
      cover: "evenement-communaute.jpg",
      event: {
        startsAt: nextSunday(now),
        endsAt: null,
        locationName: "Église Sion — MINDOUBE 2",
        locationAddress: "MINDOUBE 2, Libreville, Gabon",
        registrationEnabled: false,
        status: "PLANIFIE" as const,
      },
    },
    {
      slug: "nuit-de-priere-2026",
      type: "EVENEMENT" as const,
      title: "Nuit de prière",
      summary: "Une nuit entière de louange et d'intercession pour l'année à venir.",
      body: "Venez vivre une nuit de prière intense : louange, méditation biblique et intercession. Pique-nique offert.",
      publishedAt: inDays(-5),
      expiresAt: null,
      archivedAt: null,
      status: "PUBLIE" as const,
      cover: "priere-espoir.jpg",
      event: {
        startsAt: inDays(12),
        endsAt: null,
        locationName: "Église Sion — MINDOUBE 2",
        locationAddress: "MINDOUBE 2, Libreville, Gabon",
        registrationEnabled: true,
        capacity: 300,
        status: "PLANIFIE" as const,
      },
    },
    {
      slug: "bienvenue-nouveaux-venus",
      type: "ANNONCE" as const,
      title: "Bienvenue aux nouveaux venus",
      summary: "Chaque premier dimanche du mois, un accueil particulier est organisé pour les visiteurs.",
      body: "Si vous nous rejoignez pour la première fois, notre équipe d'accueil sera là pour vous présenter la communauté et répondre à vos questions.",
      publishedAt: inDays(-3),
      expiresAt: null,
      archivedAt: null,
      status: "PUBLIE" as const,
      cover: "annonce-lumiere.jpg",
    },
    {
      slug: "campagne-priere-octobre",
      type: "ANNONCE" as const,
      title: "Campagne de prière d'octobre",
      summary: "Rejoignez la lecture quotidienne et les temps de prière en commun.",
      body: "Pendant tout le mois, méditons ensemble sur les promesses de Dieu. Rendez-vous chaque vendredi soir à 19h.",
      publishedAt: inDays(-20),
      expiresAt: inDays(-5), // expirée : ne doit plus être visible
      archivedAt: null,
      status: "PUBLIE" as const,
    },
    {
      slug: "affiche-nuit-priere",
      type: "POSTER" as const,
      title: "Nuit de prière — Affiche",
      summary: "Visuel officiel de la nuit de prière.",
      body: null,
      publishedAt: inDays(-5),
      expiresAt: null,
      archivedAt: null,
      status: "PUBLIE" as const,
      cover: "empty-state-dove.png",
    },
  ];

  for (const item of demoContents) {
    const { event, ...rest } = item;
    const { cover, ...data } = rest as typeof rest & { cover?: string };
    const coverMediaId = cover ? mediaIds.get(cover) : undefined;
    const content = await prisma.content.upsert({
      where: { slug: item.slug },
      update: { ...data, ...(coverMediaId ? { coverMediaId } : {}) },
      create: { ...data, coverMediaId, authorId: admin.id },
    });
    if (event) {
      await prisma.event.upsert({
        where: { contentId: content.id },
        update: event,
        create: { ...event, contentId: content.id },
      });
    }
  }

  // Contenus de test du workflow éditorial (brouillon + à valider)
  const workflowSeeds = [
    {
      slug: "brouillon-reunion-jeunes",
      status: "BROUILLON" as const,
      title: "Réunion des jeunes (brouillon)",
      summary: "Brouillon de travail pour la prochaine réunion des jeunes.",
    },
    {
      slug: "a-valider-temoignage",
      status: "A_VALIDER" as const,
      title: "Témoignage à valider",
      summary: "Un témoignage soumis pour validation éditoriale.",
    },
  ];
  for (const item of workflowSeeds) {
    await prisma.content.upsert({
      where: { slug: item.slug },
      update: { status: item.status, title: item.title, summary: item.summary },
      create: {
        slug: item.slug,
        status: item.status,
        title: item.title,
        summary: item.summary,
        type: "ANNONCE",
        authorId: admin.id,
      },
    });
  }

  console.log(`Seed terminé.`);
  console.log(`  Rôles : ${Object.keys(ROLES).length}`);
  console.log(`  Permissions : ${ALL_PERMISSIONS.length}`);
  console.log(`  Admin démo : ${adminEmail}`);
  console.log(`  Contenus démo : ${demoContents.length}`);
}

function nextSunday(from: Date): Date {
  const d = new Date(from);
  const day = d.getDay(); // 0 = dimanche
  const delta = day === 0 ? 7 : 7 - day;
  d.setDate(d.getDate() + delta);
  d.setHours(8, 30, 0, 0);
  return d;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
