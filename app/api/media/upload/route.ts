import { getSessionUser, hasPermission } from "@/lib/auth/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { saveMediaUpload } from "@/lib/media-upload";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ status: "error", message: "Authentification requise." }, { status: 401 });
  }
  if (!hasPermission(user, PERMISSIONS.MEDIA_WRITE)) {
    return Response.json({ status: "error", message: "Permission insuffisante." }, { status: 403 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ status: "error", message: "Requête invalide." }, { status: 400 });
  }

  try {
    const result = await saveMediaUpload(user, formData);
    return Response.json(result, { status: result.status === "success" ? 200 : 422 });
  } catch {
    return Response.json(
      { status: "error", message: "L'envoi du visuel a échoué. Réessayez." },
      { status: 500 }
    );
  }
}
