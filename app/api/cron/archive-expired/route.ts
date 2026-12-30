import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { PUBLIC_CONTENTS_TAG } from "@/lib/content";

export const dynamic = "force-dynamic";

/**
 * Cron d'archivage : passe en ARCHIVE les contenus publiés expirés.
 * À planifier (Vercel Cron, Task Scheduler, cron système) avec
 *   Authorization: Bearer $CRON_SECRET
 * Fréquence recommandée : quotidienne.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "cron_disabled" }, { status: 503 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const expired = await prisma.content.findMany({
    where: {
      status: "PUBLIE",
      archivedAt: null,
      expiresAt: { lt: now },
    },
    select: { id: true, status: true },
    take: 200,
  });

  let archived = 0;
  for (const c of expired) {
    await prisma.$transaction([
      prisma.content.update({
        where: { id: c.id },
        data: { status: "ARCHIVE", archivedAt: now },
      }),
      prisma.contentStatusHistory.create({
        data: {
          contentId: c.id,
          fromStatus: c.status,
          toStatus: "ARCHIVE",
          note: "Archivage automatique (expiration)",
        },
      }),
    ]);
    archived++;
  }

  if (archived > 0) {
    revalidateTag(PUBLIC_CONTENTS_TAG);
    await writeAuditLog({
      actorId: null,
      action: "cron.contents_archived",
      entityType: "Content",
      metadata: { count: archived },
    });
  }

  return NextResponse.json({ archived, checked: expired.length });
}
