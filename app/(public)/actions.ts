"use server";

import { headers } from "next/headers";
import { contactRequestSchema } from "@/lib/validations/contact";
import { writeAuditLog } from "@/lib/audit";

export type ContactFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

/**
 * Réception d'une demande de contact publique.
 * Le MVP scaffold journalise la demande dans l'audit (métadonnées minimales,
 * jamais de données personnelles complètes) ; la création de la fiche Person
 * et la tâche d'accueil relèvent du back-office pastoral.
 */
export async function submitContactRequest(
  _prev: ContactFormState,
  formData: FormData
): Promise<ContactFormState> {
  const raw = {
    name: formData.get("name"),
    channel: formData.get("channel"),
    value: formData.get("value"),
    subject: formData.get("subject"),
    callbackPreference: formData.get("callbackPreference") || undefined,
    consentContact: formData.get("consentContact") === "on",
    consentNews: formData.get("consentNews") === "on",
  };

  const parsed = contactRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Merci de vérifier les champs du formulaire.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip");

  await writeAuditLog({
    actorId: null,
    action: "contact_request.received",
    entityType: "ContactRequest",
    metadata: {
      channel: parsed.data.channel,
      hasCallbackPreference: Boolean(parsed.data.callbackPreference),
      consentNews: parsed.data.consentNews === true,
      // Volontairement sans nom ni valeur de contact dans les métadonnées.
    },
    ip,
  });

  return {
    status: "success",
    message:
      "Merci ! Votre demande a bien été reçue. Nous vous recontacterons très vite.",
  };
}
