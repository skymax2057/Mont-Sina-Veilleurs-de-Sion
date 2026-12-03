"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { requirePermission, getSessionUser } from "@/lib/auth/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { sendNotificationEmail, getSiteUrl } from "@/lib/email";

// ---------- Utilisateurs ----------

const createUserSchema = z.object({
  email: z.string().email("Email invalide."),
  displayName: z.string().min(2).max(120),
  password: z.string().min(10, "Mot de passe : 10 caractères minimum."),
});

export async function createUserAction(formData: FormData) {
  const user = await requirePermission(PERMISSIONS.USERS_MANAGE);
  const parsed = createUserSchema.safeParse({
    email: formData.get("email"),
    displayName: formData.get("displayName"),
    password: formData.get("password"),
  });
  if (!parsed.success) redirect("/administration?erreur=utilisateur");
  const d = parsed.data;

  const exists = await prisma.user.findUnique({ where: { email: d.email } });
  if (exists) redirect("/administration?erreur=email-existant");

  const passwordHash = await bcrypt.hash(d.password, 12);
  const newUser = await prisma.user.create({
    data: { email: d.email, displayName: d.displayName, passwordHash },
  });

  await writeAuditLog({
    actorId: user.id,
    action: "user.created",
    entityType: "User",
    entityId: newUser.id,
  });

  await sendNotificationEmail({
    subject: "Nouveau compte utilisateur créé",
    heading: "Un compte équipe vient d'être créé dans l'administration.",
    fields: [
      { label: "Nom affiché", value: d.displayName },
      { label: "Email du compte", value: d.email },
      {
        label: "Rôles",
        value: "À attribuer dans Administration → Utilisateurs",
      },
    ],
    link: {
      href: `${getSiteUrl()}/administration`,
      label: "Gérer les utilisateurs",
    },
  });

  revalidatePath("/administration");
  redirect("/administration");
}

const rolesSchema = z.object({
  userId: z.string(),
  roleIds: z.array(z.string()).min(1, "Au moins un rôle est requis."),
});

export async function updateUserRolesAction(formData: FormData) {
  const user = await requirePermission(PERMISSIONS.USERS_MANAGE);
  const parsed = rolesSchema.safeParse({
    userId: formData.get("userId"),
    roleIds: formData.getAll("roleIds"),
  });
  if (!parsed.success) return;
  const { userId, roleIds } = parsed.data;

  // Vérifier que les rôles existent et sont uniques
  const roles = await prisma.role.findMany({ where: { id: { in: roleIds } } });
  if (roles.length !== new Set(roleIds).size) return;

  await prisma.$transaction([
    prisma.userRole.deleteMany({ where: { userId } }),
    prisma.userRole.createMany({
      data: roleIds.map((roleId) => ({ userId, roleId })),
      skipDuplicates: true,
    }),
  ]);

  await writeAuditLog({
    actorId: user.id,
    action: "user.roles_changed",
    entityType: "User",
    entityId: userId,
    metadata: { roles: roles.map((r) => r.code) },
  });
  revalidatePath("/administration");
}

const statusSchema = z.object({
  userId: z.string(),
  status: z.enum(["ACTIF", "DESACTIVE", "SUSPENDU"]),
});

export async function setUserStatusAction(formData: FormData) {
  const user = await requirePermission(PERMISSIONS.USERS_MANAGE);
  const parsed = statusSchema.safeParse({
    userId: formData.get("userId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return;
  const { userId, status } = parsed.data;

  // Interdire de se désactiver soi-même
  if (userId === user.id && status !== "ACTIF") return;

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return;

  await prisma.user.update({ where: { id: userId }, data: { status } });
  await writeAuditLog({
    actorId: user.id,
    action: "user.status_changed",
    entityType: "User",
    entityId: userId,
    metadata: { from: target.status, to: status },
  });
  revalidatePath("/administration");
}

// ---------- Rôles & permissions ----------

export async function toggleRolePermissionAction(formData: FormData) {
  const user = await requirePermission(PERMISSIONS.ROLES_MANAGE);
  const roleId = String(formData.get("roleId") ?? "");
  const permissionId = String(formData.get("permissionId") ?? "");
  const grant = formData.get("grant") === "1";
  if (!roleId || !permissionId) return;

  const [role, permission] = await Promise.all([
    prisma.role.findUnique({ where: { id: roleId } }),
    prisma.permission.findUnique({ where: { id: permissionId } }),
  ]);
  if (!role || !permission) return;

  if (grant) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId, permissionId } },
      update: {},
      create: { roleId, permissionId },
    });
  } else {
    await prisma.rolePermission.deleteMany({ where: { roleId, permissionId } });
  }

  await writeAuditLog({
    actorId: user.id,
    action: grant ? "role.permission_granted" : "role.permission_revoked",
    entityType: "Role",
    entityId: roleId,
    metadata: { permission: permission.code },
  });
  revalidatePath("/administration");
}

// ---------- Sécurité : compteur de rôles pour affichage ----------

export async function getAdminCounts() {
  const user = await getSessionUser();
  if (!user) return null;
  const [users, roles, auditCount] = await Promise.all([
    prisma.user.count(),
    prisma.role.count(),
    prisma.auditLog.count(),
  ]);
  return { users, roles, auditCount };
}
