import { mkdir, writeFile } from "fs/promises";
import path from "path";

// ---------- Stockage des médias ----------
// Trois drivers, par ordre de priorité :
//  - S3 : si S3_BUCKET + S3_ACCESS_KEY_ID + S3_SECRET_ACCESS_KEY sont définis
//    (compatible AWS S3, Cloudflare R2, MinIO via S3_ENDPOINT).
//  - Vercel Blob (store public) : si BLOB_READ_WRITE_TOKEN est défini.
//  - local : public/uploads/... — développement uniquement, car le système
//    de fichiers des fonctions Vercel est en lecture seule.
// L'URL publique d'un objet dépend du driver : mediaPublicUrl().

type StorageDriver = "s3" | "blob" | "local";

function s3Config() {
  const bucket = process.env.S3_BUCKET;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  if (!bucket || !accessKeyId || !secretAccessKey) return null;
  return {
    bucket,
    region: process.env.S3_REGION ?? "us-east-1",
    endpoint: process.env.S3_ENDPOINT || undefined,
    accessKeyId,
    secretAccessKey,
  };
}

export function isS3Configured(): boolean {
  return s3Config() !== null;
}

function storageDriver(): StorageDriver {
  if (s3Config()) return "s3";
  if (process.env.BLOB_READ_WRITE_TOKEN) return "blob";
  return "local";
}

/**
 * Base publique du store Blob. Le jeton a la forme
 * vercel_blob_rw_<storeId>_<secret> et l'hôte public du store est
 * <storeId>.public.blob.vercel-storage.com. BLOB_PUBLIC_URL permet de
 * forcer une autre base (domaine personnalisé).
 */
function blobPublicBase(): string | null {
  const override = process.env.BLOB_PUBLIC_URL?.replace(/\/$/, "");
  if (override) return override;
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  const storeId = token?.match(/^vercel_blob_rw_([a-z0-9]+)_/i)?.[1];
  return storeId ? `https://${storeId.toLowerCase()}.public.blob.vercel-storage.com` : null;
}

export async function putObject(
  key: string,
  body: Buffer | Uint8Array,
  contentType: string
): Promise<void> {
  const driver = storageDriver();

  if (driver === "s3") {
    const cfg = s3Config()!;
    const { S3Client, PutObjectCommand } = await import("@aws-sdk/client-s3");
    const client = new S3Client({
      region: cfg.region,
      endpoint: cfg.endpoint,
      forcePathStyle: Boolean(cfg.endpoint),
      credentials: {
        accessKeyId: cfg.accessKeyId,
        secretAccessKey: cfg.secretAccessKey,
      },
    });
    await client.send(
      new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      })
    );
    return;
  }

  if (driver === "blob") {
    const { put } = await import("@vercel/blob");
    // Clé déjà unique (UUID) : pas de suffixe aléatoire, pour que l'URL
    // publique se reconstruise à partir de storageKey seul.
    await put(key, Buffer.from(body), {
      access: "public",
      contentType,
      addRandomSuffix: false,
      allowOverwrite: false,
    });
    return;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Aucun stockage média configuré : définir BLOB_READ_WRITE_TOKEN (Vercel Blob) ou S3_BUCKET/S3_ACCESS_KEY_ID/S3_SECRET_ACCESS_KEY."
    );
  }

  const absPath = path.join(process.cwd(), "public", key);
  await mkdir(path.dirname(absPath), { recursive: true });
  await writeFile(absPath, body);
}

/** URL publique d'un média : chemin local, URL S3/CDN ou URL Vercel Blob. */
export function mediaPublicUrl(storageKey: string): string {
  const driver = storageDriver();
  if (driver === "s3") {
    const base = process.env.S3_PUBLIC_URL?.replace(/\/$/, "");
    if (base) return `${base}/${storageKey}`;
  }
  if (driver === "blob") {
    const base = blobPublicBase();
    if (base) return `${base}/${storageKey}`;
  }
  return `/${storageKey}`;
}
