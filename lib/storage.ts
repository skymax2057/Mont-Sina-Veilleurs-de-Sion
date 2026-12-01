import { mkdir, writeFile } from "fs/promises";
import path from "path";

// ---------- Stockage des médias ----------
// Deux drivers :
//  - local (défaut) : public/uploads/... servi par Next.js
//  - S3 : si S3_BUCKET + S3_ACCESS_KEY_ID + S3_SECRET_ACCESS_KEY sont définis
//    (compatible AWS S3, Cloudflare R2, MinIO via S3_ENDPOINT).
// L'URL publique d'un objet dépend du driver : mediaPublicUrl().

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

export async function putObject(
  key: string,
  body: Buffer | Uint8Array,
  contentType: string
): Promise<void> {
  const cfg = s3Config();
  if (cfg) {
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

  const absPath = path.join(process.cwd(), "public", key);
  await mkdir(path.dirname(absPath), { recursive: true });
  await writeFile(absPath, body);
}

/** URL publique d'un média : chemin local ou URL S3/CDN. */
export function mediaPublicUrl(storageKey: string): string {
  const base = process.env.S3_PUBLIC_URL?.replace(/\/$/, "");
  if (s3Config() && base) return `${base}/${storageKey}`;
  return `/${storageKey}`;
}
