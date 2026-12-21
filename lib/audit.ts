import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";

export type AuditEntry = {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ip?: string | null;
};

export function hashIp(ip?: string | null): string | null {
  if (!ip) return null;
  // Jamais d'IP en clair : hash salé par jour pour limiter la corrélation.
  const salt = new Date().toISOString().slice(0, 10);
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/**
 * Écriture dans le journal d'audit — append-only.
 * Ne jamais passer de données personnelles complètes dans `metadata` :
 * préférer des identifiants, statuts et compteurs.
 */
export async function writeAuditLog(entry: AuditEntry) {
  return prisma.auditLog.create({
    data: {
      actorId: entry.actorId ?? null,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId ?? null,
      metadata: entry.metadata as object | undefined,
      ipHash: hashIp(entry.ip),
    },
  });
}
