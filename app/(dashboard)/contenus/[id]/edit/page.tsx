import { notFound } from "next/navigation";
import { getSessionUser, hasPermission } from "@/lib/auth/permissions";
import { getContentForEdit } from "@/lib/content-admin";
import { ContentForm } from "@/components/shared/content-form";
import { updateContentAction } from "../../actions";
import { PERMISSIONS } from "@/lib/permissions";

export const metadata = { title: "Modifier le contenu" };
export const dynamic = "force-dynamic";

function toDateInput(d?: Date | string | null) {
  return d ? new Date(d).toISOString().slice(0, 16) : "";
}

export default async function EditerContenuPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) notFound();
  const { id } = await params;
  const content = await getContentForEdit(id);
  if (!content) notFound();

  const canWrite = hasPermission(user, PERMISSIONS.CONTENT_WRITE);
  const canPublish = hasPermission(user, PERMISSIONS.CONTENT_PUBLISH);
  const editable = ["BROUILLON", "REJETE", "A_VALIDER"].includes(content.status);
  if (!editable || !(canWrite && (content.authorId === user.id || canPublish))) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy-900">Modifier « {content.title} »</h1>
        <p className="mt-1 text-ink-secondary">
          Statut actuel : {content.status}. Les contenus publiés ne sont pas modifiables ici.
        </p>
      </div>
      <ContentForm
        mode="edit"
        action={updateContentAction}
        initial={{
          id: content.id,
          type: content.type,
          title: content.title,
          category: content.category,
          summary: content.summary,
          body: content.body,
          expiresAt: toDateInput(content.expiresAt),
          startsAt: toDateInput(content.event?.startsAt),
          endsAt: toDateInput(content.event?.endsAt),
          locationName: content.event?.locationName,
          locationAddress: content.event?.locationAddress,
          registrationEnabled: content.event?.registrationEnabled,
          capacity: content.event?.capacity,
          coverMediaId: content.coverMediaId,
        }}
      />
    </div>
  );
}
