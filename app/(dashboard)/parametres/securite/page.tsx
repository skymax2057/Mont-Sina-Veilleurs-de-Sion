import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth/permissions";
import { buildQrDataUrl } from "@/lib/mfa";
import { decryptSecret } from "@/lib/crypto";
import { RegenerateForm } from "./regenerate-form";
import { SwitchEmailForm } from "./switch-email-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";

export const metadata = { title: "Sécurité du compte" };
export const dynamic = "force-dynamic";

export default async function SecuritePage() {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");

  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!dbUser) redirect("/connexion");

  // Si le secret existe mais le MFA n'est pas confirmé, on affiche le QR pour re-scanner.
  const isEmailMethod = dbUser.mfaMethod === "EMAIL";
  let qr: string | null = null;
  let manualSecret: string | null = null;
  if (dbUser.mfaSecret && !dbUser.mfaEnabled && !isEmailMethod) {
    try {
      const plain = decryptSecret(dbUser.mfaSecret);
      qr = await buildQrDataUrl(plain, dbUser.email);
      manualSecret = plain;
    } catch {
      qr = null;
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Sécurité du compte"
        description="Double authentification — obligatoire sur Veilleurs de Sion."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Statut MFA</CardTitle>
          <CardDescription>
            {dbUser.mfaEnabled
              ? isEmailMethod
                ? "Activée — un code à 6 chiffres vous est envoyé par email à chaque connexion."
                : "Activée — votre compte est protégé par un second facteur."
              : "En attente d'activation — configurez votre second facteur à la prochaine connexion."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
            dbUser.mfaEnabled ? "bg-success/10 text-success" : "bg-brand-gold-500/15 text-brand-navy-900 dark:text-brand-gold-300"
          }`}>
            {dbUser.mfaEnabled ? "MFA activée" : "MFA non confirmée"}
          </p>
          {dbUser.mfaEnabled && (
            <p className="text-xs text-ink-secondary">
              Méthode :{" "}
              {isEmailMethod
                ? "code de vérification par email"
                : "application d'authentification (TOTP)"}
            </p>
          )}
        </CardContent>
      </Card>

      {!dbUser.mfaEnabled && qr && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Scanner le nouveau secret</CardTitle>
            <CardDescription>
              Utilisez Google Authenticator, Microsoft Authenticator ou Authy.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-center rounded-2xl border border-slate-200 bg-white p-4">
              {/* eslint-disable-next-line @next/next/no-img-element -- data URL QR */}
              <img src={qr} alt="QR code MFA" width={220} height={220} />
            </div>
            {manualSecret && (
              <div className="rounded-xl bg-surface-50 p-3 text-center">
                <p className="text-xs text-ink-secondary">Clé manuelle :</p>
                <code className="mt-1 block break-all text-xs font-semibold text-brand-navy-900 dark:text-brand-gold-300">
                  {manualSecret}
                </code>
              </div>
            )}
            <p className="text-xs text-ink-secondary">
              Vous serez invité à saisir le code à votre prochaine connexion pour activer le MFA.
            </p>
          </CardContent>
        </Card>
      )}

      {dbUser.mfaEnabled && !isEmailMethod && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recevoir les codes par email</CardTitle>
            <CardDescription>
              Vous n'avez plus besoin d'application d'authentification : un code à
              6 chiffres vous sera envoyé par email à chaque connexion. Votre
              mot de passe et un code de confirmation sont requis.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SwitchEmailForm />
          </CardContent>
        </Card>
      )}

      {isEmailMethod && dbUser.mfaEnabled && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Votre second facteur</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-ink-secondary">
              Vous recevez un code à 6 chiffres par email à chaque connexion.
              Aucune application n'est nécessaire. Si vous n'avez plus accès à
              cette boîte mail, contactez un administrateur pour réinitialiser
              votre second facteur.
            </p>
          </CardContent>
        </Card>
      )}

      {!isEmailMethod && (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Régénérer le secret</CardTitle>
          <CardDescription>
            Si vous changez de téléphone ou perdez l'accès à votre application, régénérez le
            secret. Le MFA sera désactivé jusqu'à re-scan du nouveau QR code — ou vous pourrez
            choisir le code par email à la prochaine connexion. Votre mot de passe
            est requis.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RegenerateForm />
        </CardContent>
      </Card>
      )}
    </div>
  );
}
