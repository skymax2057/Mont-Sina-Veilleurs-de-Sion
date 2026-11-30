import { requirePermission } from "@/lib/auth/permissions";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = { title: "Personnes" };

export default async function PersonnesPage() {
  await requirePermission("people:read");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy-900">Personnes suivies</h1>
        <p className="mt-1 text-ink-secondary">
          Fiches confidentielles : seules les informations nécessaires au
          suivi pastoral sont affichées, selon vos permissions.
        </p>
      </div>

      <Card>
        <CardContent className="py-12 text-center text-ink-secondary">
          Aucune fiche pour le moment. Les nouvelles demandes de contact et les
          personnes accompagnées apparaîtront ici.
        </CardContent>
      </Card>
    </div>
  );
}
