import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { getMfaTicket } from "@/lib/mfa-ticket";
import { generateTotpSecret, buildQrDataUrl } from "@/lib/mfa";
import { encryptSecret, decryptSecret } from "@/lib/crypto";
import { SetupForm } from "./setup-form";
import { EmailSetupForm } from "./email-setup-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const metadata = { title: "Configurer la double authentification" };
export const dynamic = "force-dynamic";

export default async function ConfigurerMfaPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; methode?: string }>;
}) {
  const ticket = await getMfaTicket();
  if (!ticket || ticket.stage !== "pwd") redirect("/connexion");

  const user = await prisma.user.findUnique({ where: { id: ticket.uid } });
  if (!user || user.mfaEnabled) redirect(user?.mfaEnabled ? "/connexion/verification" : "/connexion");

  const { callbackUrl, methode } = await searchParams;
  const safeCallback = callbackUrl ?? "/tableau-de-bord";

  // Étape intermédiaire : choix du second facteur.
  if (!methode) {
    const base = `/connexion/configurer?callbackUrl=${encodeURIComponent(safeCallback)}`;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-4 py-12">
        <Card className="w-full max-w-md shadow-xl">
          <CardHeader className="text-center">
            <CardTitle>Activez la double authentification</CardTitle>
            <CardDescription>
              La sécurité de votre compte est obligatoire sur Veilleurs de Sion.
              Choisissez comment recevoir votre code de vérification.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <Link
              href={`${base}&methode=email`}
              className="rounded-xl border border-slate-200 p-4 text-center transition hover:border-brand-gold-500 hover:bg-surface-50"
            >
              <p className="font-semibold text-brand-navy-900">Code par email</p>
              <p className="mt-1 text-xs text-ink-secondary">
                Un code à 6 chiffres envoyé à votre adresse email. Simple, sans application.
              </p>
            </Link>
            <Link
              href={`${base}&methode=totp`}
              className="rounded-xl border border-slate-200 p-4 text-center transition hover:border-brand-gold-500 hover:bg-surface-50"
            >
              <p className="font-semibold text-brand-navy-900">Application d'authentification</p>
              <p className="mt-1 text-xs text-ink-secondary">
                Google Authenticator, Microsoft Authenticator ou Authy via QR code.
              </p>
            </Link>
          </CardContent>
        </Card>
        <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
          <Image src="/logo-sion.jpg" alt="" width={20} height={20} className="rounded-full" />
          Veilleurs de Sion — espace sécurisé
        </p>
      </div>
    );
  }

  if (methode === "email") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-4 py-12">
        <Card className="w-full max-w-md shadow-xl">
          <CardHeader className="text-center">
            <CardTitle>Code de vérification par email</CardTitle>
            <CardDescription>
              À chaque connexion, vous recevrez un code à 6 chiffres à l'adresse{" "}
              <strong>{user.email}</strong>. Vérifiez vos spams si vous ne le voyez pas.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EmailSetupForm callbackUrl={safeCallback} />
          </CardContent>
        </Card>
        <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
          <Image src="/logo-sion.jpg" alt="" width={20} height={20} className="rounded-full" />
          Veilleurs de Sion — espace sécurisé
        </p>
      </div>
    );
  }

  // Méthode TOTP : génère et persiste le secret (chiffré) si absent — sinon réutilise l'existant.
  let plainSecret: string;
  if (user.mfaSecret) {
    try {
      plainSecret = decryptSecret(user.mfaSecret);
    } catch {
      plainSecret = generateTotpSecret();
      await prisma.user.update({
        where: { id: user.id },
        data: { mfaSecret: encryptSecret(plainSecret) },
      });
    }
  } else {
    plainSecret = generateTotpSecret();
    await prisma.user.update({
      where: { id: user.id },
      data: { mfaSecret: encryptSecret(plainSecret) },
    });
  }

  const qr = await buildQrDataUrl(plainSecret, user.email);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-4 py-12">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <CardTitle>Activez la double authentification</CardTitle>
          <CardDescription>
            La sécurité de votre compte est obligatoire sur Veilleurs de Sion.
            Scannez ce QR code avec votre application d'authentification, puis
            saisissez le code généré.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL QR */}
            <img src={qr} alt="QR code de configuration MFA" width={220} height={220} />
          </div>
          <div className="rounded-lg bg-surface-50 p-3 text-center">
            <p className="text-xs text-ink-secondary">
              Impossible de scanner ? Saisissez cette clé manuellement :
            </p>
            <code className="mt-1 block break-all text-xs font-semibold text-brand-navy-900">
              {plainSecret}
            </code>
          </div>
          <SetupForm callbackUrl={safeCallback} />
          <p className="text-center text-xs">
            <Link
              href={`/connexion/configurer?callbackUrl=${encodeURIComponent(safeCallback)}&methode=email`}
              className="text-ink-secondary underline hover:text-brand-navy-900"
            >
              Préférer un code par email ?
            </Link>
          </p>
        </CardContent>
      </Card>
      <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
        <Image src="/logo-sion.jpg" alt="" width={20} height={20} className="rounded-full" />
        Veilleurs de Sion — espace sécurisé
      </p>
    </div>
  );
}
