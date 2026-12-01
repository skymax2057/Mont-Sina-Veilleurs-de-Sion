import { requirePermission } from "@/lib/auth/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { ContentForm } from "@/components/shared/content-form";
import { createContentAction } from "../actions";

export const metadata = { title: "Nouveau contenu" };

export default async function NouveauContenuPage() {
  const user = await requirePermission(PERMISSIONS.CONTENT_WRITE);
  void user;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy-900">Nouveau contenu</h1>
        <p className="mt-1 text-ink-secondary">
          Le brouillon sera soumis à validation avant publication.
        </p>
      </div>
      <ContentForm mode="create" action={createContentAction} />
    </div>
  );
}
