import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getMfaTicket, createTicket } from "@/lib/mfa-ticket";
import { signIn } from "@/auth";

/**
 * Fin du parcours MFA : émet un ticket « mfa » puis ouvre la session
 * Auth.js (le ticket voyage dans le credential, jamais le mot de passe).
 */
export async function finalizeMfaLogin(callbackUrl: string) {
  const ticket = await getMfaTicket();
  if (!ticket) redirect("/connexion?erreur=session");
  const user = await prisma.user.findUnique({ where: { id: ticket.uid } });
  if (!user) redirect("/connexion?erreur=session");

  const mfaTicket = await createTicket(user.id, "mfa");
  const safe = callbackUrl.startsWith("/") ? callbackUrl : "/tableau-de-bord";
  await signIn("credentials", {
    email: user.email,
    ticket: mfaTicket,
    redirectTo: safe,
  });
}
