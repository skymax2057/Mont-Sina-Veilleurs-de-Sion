import { redirect } from "next/navigation";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { getMfaTicket } from "@/lib/mfa-ticket";
import { generateTotpSecret, buildQrDataUrl } from "@/lib/mfa";
import { encryptSecret, decryptSecret } from "@/lib/crypto";
import { SetupForm } from "./setup-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const metadata = { title: "Configurer la double authentification" };
export const dynamic = "force-dynamic";

export default async function ConfigurerMfaPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const ticket = await getMfaTicket();
  if (!ticket || ticket.stage !== "pwd") redirect("/connexion");

  const user = await prisma.user.findUnique({ where: { id: ticket.uid } });
  if (!user || user.mfaEnabled) redirect(user?.mfaEnabled ? "/connexion/verification" : "/connexion");

  // Génère et persiste le secret (chiffré) si absent — sinon réutilise l'existant.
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
  const { callbackUrl } = await searchParams;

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
          <div className="flex justify-center rounded-xl border border-slate-200 bg-white p-4">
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
          <SetupForm callbackUrl={callbackUrl ?? "/tableau-de-bord"} />
        </CardContent>
      </Card>
      <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
        <Image src="/logo-sion.jpg" alt="" width={20} height={20} className="rounded-full" />
        Veilleurs de Sion — espace sécurisé
      </p>
    </div>
  );
}
