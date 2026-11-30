import { requirePermission } from "@/lib/auth/permissions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PERMISSIONS, ROLE_LABELS } from "@/lib/permissions";

export const metadata = { title: "Administration" };

export default async function AdministrationPage() {
  await requirePermission(PERMISSIONS.USERS_MANAGE);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy-900">Administration</h1>
        <p className="mt-1 text-ink-secondary">
          Utilisateurs, rôles, permissions et journal d'audit.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Rôles du système</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-ink-secondary">
              {Object.values(ROLE_LABELS).map((label) => (
                <li key={label} className="flex items-center justify-between">
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Journal d'audit</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-ink-secondary">
            Chaque consultation et modification sensible est journalisée de
            manière append-only : qui, quoi, quand, objet, résultat. L'export
            est désactivé par défaut.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
