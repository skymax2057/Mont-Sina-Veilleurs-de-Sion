import { requirePermission } from "@/lib/auth/permissions";
import { listAssignableUsers } from "@/lib/pastoral";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createPersonAction } from "../actions";
import { PERMISSIONS } from "@/lib/permissions";

export const metadata = { title: "Nouvelle personne" };
export const dynamic = "force-dynamic";

const ERREURS: Record<string, string> = {
  champs: "Merci de vérifier les champs du formulaire.",
  consentement: "Le consentement est obligatoire pour créer une fiche.",
};

export default async function NouvellePersonnePage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  await requirePermission(PERMISSIONS.PEOPLE_WRITE);
  const { erreur } = await searchParams;
  const users = await listAssignableUsers();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy-900">Nouvelle fiche personne</h1>
        <p className="mt-1 text-ink-secondary">
          Ne collectez que le nécessaire. Le consentement est obligatoire et
          tracé avec sa version.
        </p>
      </div>

      {erreur && ERREURS[erreur] && (
        <p className="rounded-lg bg-danger/10 px-4 py-2 text-sm text-danger" role="alert">
          {ERREURS[erreur]}
        </p>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Identité et contact</CardTitle></CardHeader>
        <CardContent>
          <form action={createPersonAction} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="firstName">Prénom</Label>
                <Input id="firstName" name="firstName" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastName">Nom</Label>
                <Input id="lastName" name="lastName" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="preferredName">Nom d'usage / pseudonyme *</Label>
              <Input id="preferredName" name="preferredName" required />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="contactChannel">Moyen de contact</Label>
                <select id="contactChannel" name="contactChannel" className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm">
                  <option value="">—</option>
                  <option value="EMAIL">Email</option>
                  <option value="TELEPHONE">Téléphone</option>
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="AUTRE">Autre</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contactValue">Coordonnée</Label>
                <Input id="contactValue" name="contactValue" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="city">Ville / quartier</Label>
                <Input id="city" name="city" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="source">Source du contact</Label>
                <Input id="source" name="source" placeholder="ex. visite dimanche, bouche à oreille" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="assignedToId">Responsable du suivi</Label>
              <select id="assignedToId" name="assignedToId" className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm">
                <option value="">— Non assigné —</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.displayName}</option>
                ))}
              </select>
            </div>

            <fieldset className="space-y-3 rounded-lg bg-surface-50 p-4">
              <legend className="px-1 text-sm font-semibold text-brand-navy-900">
                Consentement
              </legend>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="consentContact" required className="mt-1" />
                <span>La personne accepte d'être recontactée. <span className="text-danger">*</span></span>
              </label>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="consentNews" className="mt-1" />
                <span>La personne souhaite recevoir les annonces (facultatif).</span>
              </label>
              <input type="hidden" name="consentVersion" value="v1" />
              <p className="text-xs text-ink-secondary">
                Version du texte de consentement : v1 — enregistrée avec la date
                et l'auteur de la saisie.
              </p>
            </fieldset>

            <Button type="submit">Créer la fiche</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
