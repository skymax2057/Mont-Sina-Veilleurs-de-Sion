import { getSessionUser, hasPermission } from "@/lib/auth/permissions";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS } from "@/lib/permissions";

export const dynamic = "force-dynamic";

/** Export CSV des abonnés newsletter — réservé aux administrateurs. */
export async function GET() {
  const user = await getSessionUser();
  if (!user || !hasPermission(user, PERMISSIONS.USERS_MANAGE)) {
    return new Response("Accès refusé", { status: 403 });
  }

  const subscribers = await prisma.newsletterSubscriber.findMany({
    orderBy: { createdAt: "asc" },
    select: { email: true, lang: true, source: true, createdAt: true },
  });

  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = [
    ["email", "lang", "source", "inscrit_le"],
    ...subscribers.map((s) => [
      escape(s.email),
      s.lang,
      s.source,
      s.createdAt.toISOString(),
    ]),
  ];
  const csv = rows.map((r) => r.join(",")).join("\r\n");

  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="newsletter-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
