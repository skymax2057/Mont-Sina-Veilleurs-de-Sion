import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS, type PermissionCode } from "@/lib/permissions";

export type SessionUser = {
  id: string;
  email?: string | null;
  name?: string | null;
  roles: string[];
  permissions: string[];
};

/**
 * Le JWT ne prouve que l'identité. Le statut du compte, les rôles et les
 * permissions sont relus en base à chaque requête (dédupliqués par
 * requête via cache()), afin qu'une désactivation ou une rétrogradation
 * prenne effet immédiatement.
 */
const loadCurrentUser = cache(async (userId: string): Promise<SessionUser | null> => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      displayName: true,
      status: true,
      mfaEnabled: true,
      userRoles: {
        select: {
          role: {
            select: {
              code: true,
              rolePermissions: { select: { permission: { select: { code: true } } } },
            },
          },
        },
      },
    },
  });
  if (!user || user.status !== "ACTIF" || !user.mfaEnabled) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.displayName,
    roles: user.userRoles.map((ur) => ur.role.code),
    permissions: [
      ...new Set(
        user.userRoles.flatMap((ur) => ur.role.rolePermissions.map((rp) => rp.permission.code))
      ),
    ],
  };
});

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;
  return loadCurrentUser(userId);
}

export function hasPermission(user: SessionUser | null, code: PermissionCode | string) {
  if (!user) return false;
  return user.permissions.includes(code);
}

/**
 * Redirige vers /connexion si non authentifié (ou compte révoqué),
 * /tableau-de-bord si permission manquante.
 */
export async function requirePermission(code: PermissionCode | string) {
  const user = await getSessionUser();
  if (!user) redirect("/connexion?erreur=session");
  if (!hasPermission(user, code)) redirect("/tableau-de-bord?erreur=acces-refuse");
  return user;
}

export { PERMISSIONS };
