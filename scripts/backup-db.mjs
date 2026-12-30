#!/usr/bin/env node
// Sauvegarde PostgreSQL — Veilleurs de Sion.
// Produit backups/veilleurs-YYYYMMDD-HHmm.sql.gz et purge les dumps > 14 jours.
// Usage : npm run db:backup
//   BACKUP_DIR=... pour changer le dossier de sortie.
// Restauration : gunzip -c fichier.sql.gz | docker compose exec -T db psql -U postgres -d veilleurs_de_sion

import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, statSync, unlinkSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Charge .env (pas de dépendance dotenv).
try {
  const envFile = readFileSync(path.join(ROOT, ".env"), "utf8");
  for (const line of envFile.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i > 0) {
      const k = t.slice(0, i).trim();
      const v = t.slice(i + 1).trim().replace(/^["']|["']$/g, "");
      if (!(k in process.env)) process.env[k] = v;
    }
  }
} catch { /* .env absent : les variables d'environnement suffisent */ }

const OUT_DIR = process.env.BACKUP_DIR ?? path.join(ROOT, "backups");
const RETENTION_DAYS = 14;

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL manquant (.env).");
  process.exit(1);
}

const m = databaseUrl.match(/^postgres(?:ql)?:\/\/([^:]+):([^@]+)@([^:/]+)(?::(\d+))?\/([^?]+)/);
if (!m) {
  console.error("DATABASE_URL illisible.");
  process.exit(1);
}
const [, user, password, host, port, db] = m;
const isLocal = host === "localhost" || host === "127.0.0.1";

let dump;
try {
  if (isLocal) {
    // Docker : pg_dump dans le conteneur, stdout capturé.
    dump = execFileSync(
      "docker",
      [
        "compose", "exec", "-T", "db", "pg_dump",
        "-U", user, "-d", db, "--no-owner", "--clean", "--if-exists",
      ],
      {
        cwd: ROOT,
        env: { ...process.env, PGPASSWORD: password },
        maxBuffer: 512 * 1024 * 1024,
      }
    );
  } else {
    // Base distante : on passe l'URL complète (sslmode/channel_binding inclus).
    // pg_dump local d'abord, sinon l'image Docker postgres:18 (pg_dump >= serveur).
    const args = [databaseUrl, "--no-owner", "--clean", "--if-exists"];
    const env = { ...process.env, PGPASSWORD: password };
    try {
      dump = execFileSync("pg_dump", args, { env, maxBuffer: 512 * 1024 * 1024 });
    } catch {
      dump = execFileSync(
        "docker",
        ["run", "--rm", "postgres:18-alpine", "pg_dump", ...args],
        { env, maxBuffer: 512 * 1024 * 1024 }
      );
    }
  }
} catch {
  console.error("pg_dump a échoué — pg_dump installé ou Docker disponible ?");
  process.exit(1);
}

mkdirSync(OUT_DIR, { recursive: true });
const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 12);
const file = path.join(OUT_DIR, `veilleurs-${stamp}.sql.gz`);
writeFileSync(file, gzipSync(dump));

// Rétention : supprime les dumps de plus de 14 jours.
const cutoff = Date.now() - RETENTION_DAYS * 86_400_000;
for (const f of readdirSync(OUT_DIR)) {
  if (!f.startsWith("veilleurs-") || !f.endsWith(".sql.gz")) continue;
  const fp = path.join(OUT_DIR, f);
  if (statSync(fp).mtimeMs < cutoff) {
    unlinkSync(fp);
    console.log(`  purgé : ${f}`);
  }
}

const sizeKb = (statSync(file).size / 1024).toFixed(0);
console.log(`Sauvegarde : ${file} (${sizeKb} Ko)`);
console.log("Restauration : gunzip -c <fichier> | docker compose exec -T db psql -U postgres -d veilleurs_de_sion");
