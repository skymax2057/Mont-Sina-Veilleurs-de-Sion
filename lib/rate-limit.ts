import { prisma } from "@/lib/prisma";
import { hashIp } from "@/lib/audit";

/**
 * Rate limiting adossé à l'audit : on compte les entrées AuditLog
 * correspondant à une action + IP (hashée, sel quotidien) dans une
 * fenêtre glissante. Pas de table dédiée, pas d'IP en clair.
 *
 * Le principe : les actions sensibles écrivent déjà (ou écriront)
 * une entrée d'audit par tentative — le compteur s'appuie dessus.
 * Sans IP identifiable (ex. dev local), on laisse passer.
 */
export async function isRateLimited(opts: {
  /** Actions d'audit à compter (ex. ["event.registered"]). */
  actions: string[];
  ip?: string | null;
  limit: number;
  windowMinutes: number;
}): Promise<boolean> {
  const ipHash = hashIp(opts.ip);
  if (!ipHash) return false;

  const since = new Date(Date.now() - opts.windowMinutes * 60 * 1000);
  const count = await prisma.auditLog.count({
    where: {
      action: { in: opts.actions },
      ipHash,
      occurredAt: { gt: since },
    },
  });
  return count >= opts.limit;
}
