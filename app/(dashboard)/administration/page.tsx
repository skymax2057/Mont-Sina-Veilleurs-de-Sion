import Link from "next/link";
import { requirePermission, hasPermission } from "@/lib/auth/permissions";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PERMISSIONS, ROLE_LABELS, type RoleCode } from "@/lib/permissions";
import { formatDateFR } from "@/lib/utils";
import {
  createUserAction,
  updateUserRolesAction,
  setUserStatusAction,
  toggleRolePermissionAction,
} from "./actions";

export const metadata = { title: "Administration" };
export const dynamic = "force-dynamic";

const USER_STATUS_LABELS: Record<string, string> = {
  ACTIF: "Actif",
  DESACTIVE: "Désactivé",
  SUSPENDU: "Suspendu",
};

const PERMISSION_LABELS: Record<string, string> = {
  "content:read": "Lire les contenus",
  "content:write": "Créer/modifier des contenus",
  "content:submit": "Soumettre à validation",
  "content:publish": "Publier / rejeter",
  "content:archive": "Archiver des contenus",
  "media:write": "Téléverser des médias",
  "people:read": "Lire les fiches personnes",
  "people:write": "Créer/modifier des fiches",
  "interactions:write": "Ajouter des interactions",
  "tasks:read": "Voir les tâches",
  "tasks:write": "Gérer les tâches",
  "notifications:read": "Voir les notifications",
  "audit:read": "Lire le journal d'audit",
  "users:manage": "Gérer les utilisateurs",
  "roles:manage": "Gérer les rôles",
  "settings:manage": "Paramètres système",
};

export default async function AdministrationPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  const user = await requirePermission(PERMISSIONS.USERS_MANAGE);
  const { erreur } = await searchParams;
  const canManageRoles = hasPermission(user, PERMISSIONS.ROLES_MANAGE);
  const canReadAudit = hasPermission(user, PERMISSIONS.AUDIT_READ);

  const [users, roles, permissions] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      include: { userRoles: { include: { role: true } } },
    }),
    prisma.role.findMany({
      orderBy: { code: "asc" },
      include: { rolePermissions: { include: { permission: true } } },
    }),
    prisma.permission.findMany({ orderBy: { code: "asc" } }),
  ]);

  const erreurMessages: Record<string, string> = {
    utilisateur: "Vérifiez les champs : email valide et mot de passe d'au moins 10 caractères.",
    "email-existant": "Un compte existe déjà avec cet email.",
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy-900">Administration</h1>
          <p className="mt-1 text-ink-secondary">
            Utilisateurs, rôles, permissions et journal d'audit — chaque action
            est tracée.
          </p>
        </div>
        {canReadAudit && (
          <Button asChild variant="outline">
            <Link href="/administration/audit">Journal d'audit</Link>
          </Button>
        )}
      </div>

      {erreur && erreurMessages[erreur] && (
        <p className="rounded-lg bg-danger/10 px-4 py-2 text-sm text-danger" role="alert">
          {erreurMessages[erreur]}
        </p>
      )}

      {/* ---------- Utilisateurs ---------- */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-brand-navy-900">Utilisateurs</h2>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Créer un compte</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={createUserAction} className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="displayName">Nom affiché</Label>
                <Input id="displayName" name="displayName" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="password">Mot de passe</Label>
                <Input id="password" name="password" type="password" required minLength={10} />
              </div>
              <div className="flex items-end">
                <Button type="submit">Créer le compte</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-ink-secondary">
                <th className="px-4 py-3">Utilisateur</th>
                <th className="px-4 py-3">Rôles</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Dernière connexion</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-slate-100 align-top last:border-0">
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink-900">{u.displayName}</p>
                    <p className="text-xs text-ink-secondary">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {u.userRoles.map((ur) => (
                        <Badge key={ur.roleId} variant="outline">
                          {ROLE_LABELS[ur.role.code as RoleCode] ?? ur.role.label}
                        </Badge>
                      ))}
                      {u.userRoles.length === 0 && (
                        <span className="text-xs text-ink-secondary">Aucun rôle</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={u.status === "ACTIF" ? "success" : "danger"}>
                      {USER_STATUS_LABELS[u.status] ?? u.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-ink-secondary">
                    {u.lastLoginAt ? formatDateFR(u.lastLoginAt) : "Jamais"}
                  </td>
                  <td className="px-4 py-3">
                    <details className="group">
                      <summary className="cursor-pointer text-xs font-medium text-brand-navy-700 hover:underline">
                        Gérer
                      </summary>
                      <div className="mt-3 space-y-3">
                        <form action={updateUserRolesAction} className="space-y-2">
                          <input type="hidden" name="userId" value={u.id} />
                          <p className="text-xs font-medium text-ink-secondary">Rôles</p>
                          <div className="grid grid-cols-2 gap-1">
                            {roles.map((r) => {
                              const checked = u.userRoles.some((ur) => ur.roleId === r.id);
                              return (
                                <label key={r.id} className="flex items-center gap-1.5 text-xs">
                                  <input
                                    type="checkbox"
                                    name="roleIds"
                                    value={r.id}
                                    defaultChecked={checked}
                                  />
                                  {ROLE_LABELS[r.code as RoleCode] ?? r.label}
                                </label>
                              );
                            })}
                          </div>
                          <Button type="submit" size="sm" variant="outline">
                            Enregistrer les rôles
                          </Button>
                        </form>
                        <form action={setUserStatusAction} className="flex items-center gap-2">
                          <input type="hidden" name="userId" value={u.id} />
                          <select
                            name="status"
                            defaultValue={u.status}
                            className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs"
                            aria-label="Statut du compte"
                          >
                            {Object.entries(USER_STATUS_LABELS).map(([v, l]) => (
                              <option key={v} value={v}>{l}</option>
                            ))}
                          </select>
                          <Button type="submit" size="sm" variant="outline">
                            Appliquer
                          </Button>
                        </form>
                      </div>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ---------- Rôles & permissions ---------- */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-brand-navy-900">Rôles & permissions</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {canManageRoles
              ? "Cochez ou décochez une permission pour l'accorder ou la retirer au rôle. Chaque modification est auditée."
              : "Matrice actuelle en lecture seule."}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {roles.map((role) => {
            const granted = new Set(role.rolePermissions.map((rp) => rp.permission.code));
            return (
              <Card key={role.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    {ROLE_LABELS[role.code as RoleCode] ?? role.label}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1.5">
                    {permissions.map((perm) => {
                      const isGranted = granted.has(perm.code);
                      return (
                        <li key={perm.id} className="flex items-center justify-between gap-2">
                          <span className="text-xs text-ink-secondary">
                            {PERMISSION_LABELS[perm.code] ?? perm.code}
                          </span>
                          {canManageRoles ? (
                            <form action={toggleRolePermissionAction}>
                              <input type="hidden" name="roleId" value={role.id} />
                              <input type="hidden" name="permissionId" value={perm.id} />
                              <input type="hidden" name="grant" value={isGranted ? "0" : "1"} />
                              <button
                                type="submit"
                                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                  isGranted
                                    ? "bg-success/10 text-success hover:bg-danger/10 hover:text-danger"
                                    : "bg-slate-100 text-ink-secondary hover:bg-success/10 hover:text-success"
                                }`}
                                title={isGranted ? "Cliquer pour retirer" : "Cliquer pour accorder"}
                              >
                                {isGranted ? "Oui" : "Non"}
                              </button>
                            </form>
                          ) : (
                            <Badge variant={isGranted ? "success" : "outline"}>
                              {isGranted ? "Oui" : "Non"}
                            </Badge>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
