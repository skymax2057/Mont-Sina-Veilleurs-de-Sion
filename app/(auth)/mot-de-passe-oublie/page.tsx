import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getMfaTicket, clearMfaTicket } from "@/lib/mfa-ticket";
import { RequestResetForm, ConfirmResetForm } from "./reset-forms";

export const metadata = { title: "Mot de passe oublié" };
export const dynamic = "force-dynamic";

export default async function MotDePasseOubliePage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  const ticket = await getMfaTicket();
  const { erreur } = await searchParams;

  // Étape 2 : ticket de reset valide → formulaire code + nouveau mot de passe.
  if (ticket?.stage === "reset") {
    const user = await prisma.user.findUnique({
      where: { id: ticket.uid },
      select: { email: true, status: true },
    });
    if (!user || user.status !== "ACTIF") {
      await clearMfaTicket();
      redirect("/mot-de-passe-oublie");
    }
    return (
      <Shell>
        {erreur === "tentatives" && (
          <p role="alert" className="mb-4 w-full max-w-md rounded-md border border-border bg-muted px-4 py-3 text-center text-sm text-foreground">
            Trop de tentatives. Demandez un nouveau code.
          </p>
        )}
        <ConfirmResetForm email={user.email} />
      </Shell>
    );
  }

  // Étape 1 : demande du code.
  return (
    <Shell>
      <RequestResetForm />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-3">
        <Image
          src="/logo-sion.jpg"
          alt="Logo Église Sion"
          width={48}
          height={48}
          className="h-12 w-12 rounded-full object-cover"
        />
        <span className="text-lg font-semibold text-ink-900">Veilleurs de Sion</span>
      </Link>
      {children}
      <p className="mt-6 text-xs text-muted-foreground">
        Espace réservé — accès équipe &amp; administration
      </p>
    </div>
  );
}
