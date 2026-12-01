import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";

const NAV = [
  { href: "/#mission", label: "Mission" },
  { href: "/evenements", label: "Événements" },
  { href: "/annonces", label: "Annonces" },
  { href: "/affiches", label: "Affiches" },
  { href: "/#contact", label: "Contact" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/logo-mont-sinai.jpg"
            alt="Logo Église Mont-Sinaï"
            width={44}
            height={44}
            className="h-11 w-11 rounded-full object-cover"
            priority
          />
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-brand-navy-900">
              Veilleurs de Sion
            </span>
            <span className="block text-xs text-ink-secondary">
              Église Mont-Sinaï · C.I.M.P
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Navigation principale">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-ink-900 hover:text-brand-navy-700"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link href="/connexion">Connexion</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/#contact">Nous contacter</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
