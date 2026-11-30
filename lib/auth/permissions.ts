import { auth } from "@/auth";
import { PERMISSIONS, type PermissionCode } from "@/lib/permissions";
import { redirect } from "next/navigation";

export type SessionUser = {
  id: string;
  email?: string | null;
  name?: string | null;
  roles: string[];
  permissions: string[];
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user) return null;
  return session.user as unknown as SessionUser;
}

export function hasPermission(user: SessionUser | null, code: PermissionCode | string) {
  if (!user) return false;
  return user.permissions.includes(code);
}

/** Redirige vers /connexion si non authentifié, /tableau-de-bord si permission manquante. */
export async function requirePermission(code: PermissionCode | string) {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");
  if (!hasPermission(user, code)) redirect("/tableau-de-bord?erreur=acces-refuse");
  return user;
}

export { PERMISSIONS };
