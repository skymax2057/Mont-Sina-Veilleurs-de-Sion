import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { mediaPublicUrl } from "@/lib/storage";
import { PageHeader } from "@/components/shared/page-header";
import { MediaLibrary } from "@/components/dashboard/media-library";

export const metadata = { title: "Médiathèque" };
export const dynamic = "force-dynamic";

export default async function MediasPage() {
  await requirePermission(PERMISSIONS.MEDIA_WRITE);

  const assets = await prisma.mediaAsset.findMany({
    orderBy: { createdAt: "desc" },
    take: 120,
    include: { uploadedBy: { select: { displayName: true } } },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Médiathèque"
        description="Envoyez des visuels et assignez-les à un album : ils apparaissent alors dans la galerie publique."
      />
      <MediaLibrary
        assets={assets.map((a) => ({
          id: a.id,
          url: mediaPublicUrl(a.storageKey),
          altText: a.altText,
          galleryCategory: a.galleryCategory,
          sizeBytes: a.sizeBytes,
          createdAt: a.createdAt.toISOString(),
          uploadedByName: a.uploadedBy.displayName,
        }))}
      />
    </div>
  );
}
