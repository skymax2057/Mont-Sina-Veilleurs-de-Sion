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
  ],
  [ROLES.ACCOMPAGNATEUR]: [
    PERMISSIONS.PEOPLE_READ,
    PERMISSIONS.PEOPLE_WRITE,
    PERMISSIONS.INTERACTIONS_WRITE,
    PERMISSIONS.TASKS_READ,
    PERMISSIONS.TASKS_WRITE,
    PERMISSIONS.NOTIFICATIONS_READ,
  ],
  [ROLES.RESPONSABLE_MINISTERE]: [
    PERMISSIONS.CONTENT_READ,
    PERMISSIONS.CONTENT_WRITE,
    PERMISSIONS.CONTENT_SUBMIT,
    PERMISSIONS.MEDIA_WRITE,
    PERMISSIONS.PEOPLE_READ,
    PERMISSIONS.TASKS_READ,
    PERMISSIONS.NOTIFICATIONS_READ,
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

  console.log(`Seed terminé.`);
  console.log(`  Rôles : ${Object.keys(ROLES).length}`);
  console.log(`  Permissions : ${ALL_PERMISSIONS.length}`);
  console.log(`  Admin démo : ${adminEmail}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
