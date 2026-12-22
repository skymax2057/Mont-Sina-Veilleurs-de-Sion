import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "./auth.config";

// Instance allégée pour l'Edge : pas de Prisma/bcrypt dans le bundle
// (limite Vercel Edge Functions = 1 MB). La session JWT est décodée
// avec AUTH_SECRET ; les permissions sont revérifiées côté serveur.
const { auth } = NextAuth(authConfig);

// Routes back-office protégées — la vérification fine des permissions
// est refaite dans chaque page/composant serveur (jamais côté UI seul).
const PROTECTED_PREFIXES = [
  "/tableau-de-bord",
  "/personnes",
  "/contenus",
  "/administration",
  "/notifications",
  "/parametres",
  "/messages",
];

const SESSION_COOKIES = ["authjs.session-token", "__Secure-authjs.session-token"];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const needsAuth = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));

  if (needsAuth && !req.auth) {
    const url = new URL("/connexion", req.nextUrl.origin);
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  // Session révoquée côté serveur (compte désactivé, MFA retiré…) : on
  // efface le cookie JWT pour éviter une boucle /connexion ⇄ /tableau-de-bord.
  if (pathname === "/connexion" && req.nextUrl.searchParams.get("erreur") === "session") {
    const res = NextResponse.next();
    for (const name of SESSION_COOKIES) res.cookies.delete(name);
    return res;
  }

  // Un visiteur déjà connecté qui va sur /connexion est renvoyé au tableau de bord.
  if (pathname === "/connexion" && req.auth) {
    return NextResponse.redirect(new URL("/tableau-de-bord", req.nextUrl.origin));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/tableau-de-bord/:path*",
    "/personnes/:path*",
    "/contenus/:path*",
    "/administration/:path*",
    "/notifications/:path*",
    "/parametres/:path*",
    "/messages/:path*",
    "/connexion/:path*",
  ],
};
