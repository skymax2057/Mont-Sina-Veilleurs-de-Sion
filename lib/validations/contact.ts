import { z } from "zod";

export const contactRequestSchema = z.object({
  name: z.string().min(2, "Merci d'indiquer votre nom ou un pseudonyme.").max(120),
  channel: z.enum(["EMAIL", "TELEPHONE", "WHATSAPP"], {
    message: "Choisissez un moyen de contact.",
  }),
  value: z.string().min(3, "Merci d'indiquer un moyen de contact valide.").max(200),
  subject: z.string().min(3, "Précisez votre demande.").max(300),
  callbackPreference: z.string().max(200).optional(),
  consentContact: z.literal(true, {
    message: "Votre accord est nécessaire pour être recontacté.",
  }),
  consentNews: z.boolean().optional(),
});

export type ContactRequestInput = z.infer<typeof contactRequestSchema>;
