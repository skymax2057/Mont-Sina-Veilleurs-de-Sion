import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyTicket } from "@/lib/mfa-ticket";

// Le mot de passe est vérifié en amont (server action /connexion) puis un
// ticket MFA signé est exigé ici — jamais de mot de passe dans ce flux.
const credentialsSchema = z.object({
  email: z.string().email(),
  ticket: z.string().min(10),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/connexion" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        ticket: { label: "Ticket MFA", type: "text" },
      },
      async authorize(rawCredentials) {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;
        const { email, ticket } = parsed.data;

        // Le ticket doit provenir du parcours MFA complet (étape "mfa").
        const payload = await verifyTicket(ticket);
        if (!payload || payload.stage !== "mfa") return null;

        const user = await prisma.user.findUnique({
          where: { id: payload.uid },
          include: {
            userRoles: {
              include: {
                role: {
                  include: {
                    rolePermissions: { include: { permission: true } },
                  },
                },
              },
            },
          },
        });

        // Double sécurité : l'email du ticket doit correspondre au compte.
        if (!user || user.status !== "ACTIF" || user.email !== email.toLowerCase()) {
          return null;
        }
        if (!user.mfaEnabled) return null; // MFA obligatoire : jamais de session sans 2FA

        const roles = user.userRoles.map((ur) => ur.role.code);
        const permissions = [
          ...new Set(
            user.userRoles.flatMap((ur) =>
              ur.role.rolePermissions.map((rp) => rp.permission.code)
            )
          ),
        ];

        prisma.user
          .update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
          .catch(() => {});

        return {
          id: user.id,
          email: user.email,
          name: user.displayName,
          roles,
          permissions,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.uid = user.id;
        token.roles = (user as { roles?: string[] }).roles ?? [];
        token.permissions =
          (user as { permissions?: string[] }).permissions ?? [];
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.uid as string;
        session.user.roles = (token.roles as string[]) ?? [];
        session.user.permissions = (token.permissions as string[]) ?? [];
      }
      return session;
    },
  },
});
