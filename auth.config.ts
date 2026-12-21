import type { NextAuthConfig } from "next-auth";

// Configuration edge-safe pour le middleware : aucune dépendance Node
// (pas de Prisma, pas de bcrypt). Le middleware ne fait que vérifier la
// présence d'une session JWT valide — les permissions sont revérifiées
// côté serveur dans chaque page via lib/auth/permissions.
export const authConfig = {
  session: { strategy: "jwt" },
  pages: { signIn: "/connexion" },
  providers: [],
} satisfies NextAuthConfig;
