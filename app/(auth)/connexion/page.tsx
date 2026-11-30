import Link from "next/link";
import Image from "next/image";
import { LoginForm } from "./login-form";

export const metadata = { title: "Connexion" };

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-50 px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-3">
        <Image
          src="/logo-mont-sinai.jpg"
          alt="Logo Église Mont-Sinaï"
          width={56}
          height={56}
          className="h-14 w-14 rounded-full object-cover"
        />
        <span className="text-lg font-semibold text-brand-navy-900">
          Veilleurs de Sion
        </span>
      </Link>
      <LoginForm callbackUrl={callbackUrl} />
      <p className="mt-6 text-sm text-ink-secondary">
        <Link href="/" className="text-brand-navy-700 underline">
          Retour à l'accueil
        </Link>
      </p>
    </div>
  );
}
