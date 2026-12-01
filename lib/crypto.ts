import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

// Chiffrement AES-256-GCM des secrets MFA au repos.
// Clé dérivée de MFA_SECRET_KEY (ou AUTH_SECRET en repli) — jamais stockée en base.

function getKey(): Buffer {
  const raw =
    process.env.MFA_SECRET_KEY ??
    process.env.AUTH_SECRET ??
    "dev-only-insecure-key-change-me";
  return createHash("sha256").update(`mfa:${raw}`).digest();
}

export function encryptSecret(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getKey(), iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}.${tag.toString("base64")}.${enc.toString("base64")}`;
}

export function decryptSecret(payload: string): string {
  const [ivB64, tagB64, dataB64] = payload.split(".");
  const decipher = createDecipheriv(
    "aes-256-gcm",
    getKey(),
    Buffer.from(ivB64, "base64")
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64")),
    decipher.final(),
  ]).toString("utf8");
}
