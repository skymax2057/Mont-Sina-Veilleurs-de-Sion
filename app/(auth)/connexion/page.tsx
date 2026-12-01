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
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-brand-navy-900 px-4 py-12">
      <Image
        src="/images/priere-espoir.jpg"
        alt=""
        fill
        priority
        className="object-cover opacity-20"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-brand-navy-900/60 to-brand-navy-900/90" />
      <div className="relative flex w-full flex-col items-center">
      <Link href="/" className="mb-8 flex items-center gap-3">
        <Image
          src="/logo-mont-sinai.jpg"
          alt="Logo Église Mont-Sinaï"
          width={56}
          height={56}
          className="h-14 w-14 rounded-full object-cover"
        />
        <span className="text-lg font-semibold text-white">
          Veilleurs de Sion
        </span>
      </Link>
      <LoginForm callbackUrl={callbackUrl} />
      <p className="mt-6 text-sm text-white/70">
        <Link href="/" className="text-brand-gold-300 underline">
          Retour à l'accueil
        </Link>
      </p>
      </div>
    </div>
  );
}
