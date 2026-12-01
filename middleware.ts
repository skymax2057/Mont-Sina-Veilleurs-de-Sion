import { auth } from "@/auth";
import { NextResponse } from "next/server";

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

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const needsAuth = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));

  if (needsAuth && !req.auth) {
    const url = new URL("/connexion", req.nextUrl.origin);
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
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
