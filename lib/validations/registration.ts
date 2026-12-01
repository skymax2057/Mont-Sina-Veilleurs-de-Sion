import { z } from "zod";

// Inscription publique à un événement (US-14) — données minimales,
// consentement explicite obligatoire (finalité EVENEMENT).
export const registrationSchema = z.object({
  firstName: z.string().min(2, "Prénom trop court.").max(80),
  lastName: z.string().min(2, "Nom trop court.").max(80),
  email: z.string().email("Adresse email invalide.").max(200),
  phone: z.string().max(30).optional().or(z.literal("")),
  guests: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? 0 : Number(v)),
    z.number().int().min(0).max(4, "4 invités maximum par inscription.")
  ),
  message: z.string().max(1000).optional().or(z.literal("")),
  consent: z.literal(true, {
    message: "Votre accord est nécessaire pour gérer votre inscription.",
  }),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
