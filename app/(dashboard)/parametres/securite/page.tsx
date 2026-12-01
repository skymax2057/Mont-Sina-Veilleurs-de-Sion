import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth/permissions";
import { buildQrDataUrl } from "@/lib/mfa";
import { decryptSecret } from "@/lib/crypto";
import { RegenerateForm } from "./regenerate-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const metadata = { title: "Sécurité du compte" };
export const dynamic = "force-dynamic";

export default async function SecuritePage() {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");

  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!dbUser) redirect("/connexion");

  // Si le secret existe mais le MFA n'est pas confirmé, on affiche le QR pour re-scanner.
  let qr: string | null = null;
  let manualSecret: string | null = null;
  if (dbUser.mfaSecret && !dbUser.mfaEnabled) {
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
      <div>
        <h1 className="font-display text-2xl font-semibold text-brand-navy-900">Sécurité du compte</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Double authentification (TOTP) — obligatoire sur Veilleurs de Sion.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Statut MFA</CardTitle>
          <CardDescription>
            {dbUser.mfaEnabled
              ? "Activée — votre compte est protégé par un second facteur."
              : "En attente d'activation — scannez le QR code ci-dessous."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
            dbUser.mfaEnabled ? "bg-success/10 text-success" : "bg-brand-gold-500/15 text-brand-navy-900"
          }`}>
            {dbUser.mfaEnabled ? "MFA activée" : "MFA non confirmée"}
          </p>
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
            <div className="flex justify-center rounded-xl border border-slate-200 bg-white p-4">
              {/* eslint-disable-next-line @next/next/no-img-element -- data URL QR */}
              <img src={qr} alt="QR code MFA" width={220} height={220} />
            </div>
            {manualSecret && (
              <div className="rounded-lg bg-surface-50 p-3 text-center">
                <p className="text-xs text-ink-secondary">Clé manuelle :</p>
                <code className="mt-1 block break-all text-xs font-semibold text-brand-navy-900">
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

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Régénérer le secret</CardTitle>
          <CardDescription>
            Si vous changez de téléphone ou perdez l'accès à votre application, régénérez le
            secret. Le MFA sera désactivé jusqu'à re-scan du nouveau QR code. Votre mot de passe
            est requis.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RegenerateForm />
        </CardContent>
      </Card>
    </div>
  );
}
