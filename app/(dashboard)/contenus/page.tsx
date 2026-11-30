import { requirePermission } from "@/lib/auth/permissions";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Contenus" };

export default async function ContenusPage() {
  await requirePermission("content:read");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy-900">Contenus éditoriaux</h1>
        <p className="mt-1 text-ink-secondary">
          Cycle de vie : brouillon → à valider → publié → archivé. Un auteur
          crée, un valideur publie.
        </p>
      </div>

      <Card>
        <CardContent className="py-12 text-center text-ink-secondary">
          <Badge variant="outline" className="mb-3">Bientôt disponible</Badge>
          <p>
            La liste des annonces, événements et affiches avec leur statut de
            publication sera affichée ici.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
