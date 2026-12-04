import { redirect } from "next/navigation";
import { getMfaTicket } from "@/lib/mfa-ticket";
import { TotpForm } from "./totp-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const metadata = { title: "Vérification" };

export default async function VerificationPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; erreur?: string }>;
}) {
  const ticket = await getMfaTicket();
  if (!ticket || ticket.stage !== "pwd") redirect("/connexion");

  const { callbackUrl, erreur } = await searchParams;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-4 py-12">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <CardTitle>Vérification en deux étapes</CardTitle>
          <CardDescription>
            Ouvrez votre application d'authentification (Google Authenticator,
            Authy…) et saisissez le code à 6 chiffres.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {erreur === "mfa-tentatives" && (
            <p className="mb-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
              Trop de tentatives. Reconnectez-vous pour recommencer.
            </p>
          )}
          <TotpForm callbackUrl={callbackUrl ?? "/tableau-de-bord"} />
        </CardContent>
      </Card>
    </div>
  );
}
