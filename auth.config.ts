import type { NextAuthConfig } from "next-auth";

// Configuration edge-safe pour le middleware : aucune dépendance Node
// (pas de Prisma, pas de bcrypt). Le middleware ne fait que vérifier la
// présence d'une session JWT valide — le statut du compte et les
// permissions sont relus en base côté serveur via lib/auth/permissions.

/** Durée de vie maximale d'une session inactive (8 h). */
export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

export const authConfig = {
  session: {
    strategy: "jwt",
    maxAge: SESSION_MAX_AGE_SECONDS,
    // Le jeton est réémis au plus toutes les 15 min lors d'une activité.
    updateAge: 15 * 60,
  },
  jwt: { maxAge: SESSION_MAX_AGE_SECONDS },
  pages: { signIn: "/connexion" },
  providers: [],
} satisfies NextAuthConfig;
