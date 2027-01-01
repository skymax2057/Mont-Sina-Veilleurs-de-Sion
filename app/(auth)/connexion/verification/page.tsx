import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getMfaTicket } from "@/lib/mfa-ticket";
import { TotpForm } from "./totp-form";
import { EmailCodeForm } from "./email-code-form";
import { EmailFallback } from "./email-fallback";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const metadata = { title: "Vérification" };
export const dynamic = "force-dynamic";

export default async function VerificationPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; erreur?: string }>;
}) {
  const ticket = await getMfaTicket();
  if (!ticket || ticket.stage !== "pwd") redirect("/connexion");

  const user = await prisma.user.findUnique({
    where: { id: ticket.uid },
    select: { mfaMethod: true, email: true },
  });

  const { callbackUrl, erreur } = await searchParams;
  const isEmail = user?.mfaMethod === "EMAIL";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-4 py-12">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <CardTitle>Vérification en deux étapes</CardTitle>
          <CardDescription>
            {isEmail
              ? "Recevez un code à 6 chiffres par email, puis saisissez-le ci-dessous."
              : "Ouvrez votre application d'authentification (Google Authenticator, Authy…) et saisissez le code à 6 chiffres."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {erreur === "mfa-tentatives" && (
            <p className="mb-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
              Trop de tentatives. Reconnectez-vous pour recommencer.
            </p>
          )}
          {isEmail ? (
            <EmailCodeForm callbackUrl={callbackUrl ?? "/tableau-de-bord"} email={user?.email ?? ""} />
          ) : (
            <div className="space-y-4">
              <TotpForm callbackUrl={callbackUrl ?? "/tableau-de-bord"} />
              <EmailFallback callbackUrl={callbackUrl ?? "/tableau-de-bord"} email={user?.email ?? ""} />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
