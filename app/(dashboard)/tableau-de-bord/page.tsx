import { getSessionUser } from "@/lib/auth/permissions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Tableau de bord" };

export default async function TableauDeBordPage() {
  const user = await getSessionUser();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy-900">Bonjour {user?.name}</h1>
        <p className="mt-1 text-ink-secondary">
          Voici vos priorités du jour. Chaque action est traçable et réversible.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Tâches en retard", "0", "tasks:read"],
          ["Tâches à venir", "0", "tasks:read"],
          ["Nouveaux contacts", "0", "people:read"],
          ["Contenus à valider", "0", "content:publish"],
        ].map(([label, value, perm]) => {
          const allowed = user?.permissions.includes(perm as string);
          return (
            <Card key={label as string}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-ink-secondary">
                  {label as string}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {allowed ? (
                  <p className="text-3xl font-bold text-brand-navy-900">{value}</p>
                ) : (
                  <Badge variant="outline">Accès restreint</Badge>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Prochaines actions</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-ink-secondary">
          Les tâches de suivi pastoral apparaîtront ici. Chaque fiche indique le
          responsable, la prochaine action et l'échéance — conformément au
          principe « toujours afficher le responsable et la prochaine action ».
        </CardContent>
      </Card>
    </div>
  );
}
