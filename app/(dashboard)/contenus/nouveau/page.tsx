import { requirePermission } from "@/lib/auth/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { ContentForm } from "@/components/shared/content-form";
import { PageHeader } from "@/components/shared/page-header";
import { createContentAction } from "../actions";

export const metadata = { title: "Nouveau contenu" };

export default async function NouveauContenuPage() {
  const user = await requirePermission(PERMISSIONS.CONTENT_WRITE);
  void user;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Nouveau contenu"
        description="Le brouillon sera soumis à validation avant publication."
      />
      <ContentForm mode="create" action={createContentAction} />
    </div>
  );
}
