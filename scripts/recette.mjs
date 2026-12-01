#!/usr/bin/env node
// Recette smoke — Veilleurs de Sion.
// Vérifie les routes publiques, l'API publique et les protections auth.
// Usage : npm run dev (ou next start) dans un terminal, puis :
//   npm run test:smoke            (BASE_URL=http://localhost:3000 par défaut)
// Les parcours interactifs (formulaires, MFA) sont dans docs/recette-checklist.md.

const BASE = process.env.BASE_URL ?? "http://localhost:3000";

let passed = 0;
let failed = 0;
const failures = [];

async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✅ ${name}`);
  } catch (e) {
    failed++;
    failures.push(`${name}: ${e.message}`);
    console.log(`  ❌ ${name} — ${e.message}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function get(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, { redirect: "manual", ...opts });
  return res;
}

const PUBLIC_PAGES = [
  "/",
  "/a-propos",
  "/galerie",
  "/contact",
  "/faq",
  "/annonces",
  "/evenements",
  "/affiches",
  "/connexion",
];

const PROTECTED = [
  "/tableau-de-bord",
  "/personnes",
  "/contenus",
  "/administration",
  "/notifications",
  "/messages",
  "/parametres/securite",
];

console.log(`\nRecette smoke — ${BASE}\n`);

for (const p of PUBLIC_PAGES) {
  await check(`GET ${p} → 200`, async () => {
    const res = await get(p);
    assert(res.status === 200, `statut ${res.status}`);
  });
}

await check("GET /api/public/content?type=ANNONCE → 200 + tableau", async () => {
  const res = await get("/api/public/content?type=ANNONCE&limit=5");
  assert(res.status === 200, `statut ${res.status}`);
  const data = await res.json();
  assert(Array.isArray(data.items), "champ 'items' tableau attendu");
});

await check("GET /api/public/content?type=INVALID → 400", async () => {
  const res = await get("/api/public/content?type=INVALID");
  assert(res.status === 400, `statut ${res.status}`);
});

await check("GET /api/public/content/slug-inexistant → 404", async () => {
  const res = await get("/api/public/content/ce-slug-nexiste-pas-12345");
  assert(res.status === 404, `statut ${res.status}`);
});

for (const p of PROTECTED) {
  await check(`GET ${p} sans session → 307 /connexion`, async () => {
    const res = await get(p);
    assert(res.status === 307 || res.status === 308, `statut ${res.status}`);
    const loc = res.headers.get("location") ?? "";
    assert(loc.includes("/connexion"), `redirect vers ${loc}`);
  });
}

await check("GET /inexistant → 404", async () => {
  const res = await get("/cette-page-nexiste-pas");
  assert(res.status === 404, `statut ${res.status}`);
});

await check("GET /sitemap.xml → 200", async () => {
  const res = await get("/sitemap.xml");
  assert(res.status === 200, `statut ${res.status}`);
});

await check("GET /robots.txt → 200", async () => {
  const res = await get("/robots.txt");
  assert(res.status === 200, `statut ${res.status}`);
});

await check("GET /manifest.webmanifest → 200", async () => {
  const res = await get("/manifest.webmanifest");
  assert(res.status === 200, `statut ${res.status}`);
});

console.log(`\n${passed} réussis, ${failed} échoués\n`);
if (failed > 0) {
  console.log("Échecs :");
  failures.forEach((f) => console.log(`  - ${f}`));
  process.exit(1);
}
