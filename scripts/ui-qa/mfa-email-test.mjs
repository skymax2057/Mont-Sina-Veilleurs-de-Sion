// Test émulation du MFA par email — Veilleurs de Sion.
// Couvre : choix de méthode à l'enrôlement, envoi du code, confirmation,
// puis login suivant avec code email. Le code réel est remplacé en base
// par un code connu (l'email part quand même vers la vraie boîte).
// Usage : node --env-file=.env scripts/ui-qa/mfa-email-test.mjs
// Option : BASE_URL=https://veilleurs-de-sion.vercel.app

import { chromium } from "playwright";
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "https://veilleurs-de-sion.vercel.app";
const TEST_EMAIL = "mbouloumaxyoanr.2+mfatest@gmail.com";
const TEST_PASSWORD = "MfaTest572000";
const TEST_USER_ID = "cmfatestuser0001mfaemailtest";
const KNOWN_CODE = "135790";

const envText = readFileSync(new URL("../../.env", import.meta.url), "utf8");
const env = Object.fromEntries(
  envText.split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    })
);
const DBURL = env.DATABASE_URL;
const MFA_SECRET = env.MFA_SECRET_KEY ?? env.AUTH_SECRET;
const DOCKER_CONTAINER = process.env.PG_CONTAINER ?? "synapse_postgres";

function psql(sql) {
  return execSync(
    `docker exec -i ${DOCKER_CONTAINER} psql "${DBURL}" -t -A -c "${sql.replace(/"/g, '\\"')}"`,
    { encoding: "utf8" }
  ).trim();
}

function codeHash(code, userId) {
  return createHash("sha256")
    .update(`mfa-email:${MFA_SECRET}:${userId}:${code}`)
    .digest("hex");
}

// Remplace l'empreinte du code le plus récent par celle d'un code connu.
function forceKnownCode() {
  const hash = codeHash(KNOWN_CODE, TEST_USER_ID);
  psql(
    `UPDATE mfa_email_codes SET "codeHash"='${hash}' WHERE id = (SELECT id FROM mfa_email_codes WHERE "userId"='${TEST_USER_ID}' ORDER BY "createdAt" DESC LIMIT 1);`
  );
}

const results = [];
function report(name, ok, detail = "") {
  results.push({ name, ok });
  console.log(`  ${ok ? "✅" : "❌"} ${name}${detail ? ` — ${detail}` : ""}`);
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); // mobile
const page = await ctx.newPage();
page.setDefaultTimeout(180000);

async function loginStep() {
  await page.goto(`${BASE}/connexion`, { waitUntil: "domcontentloaded" });
  await page.fill("#email", TEST_EMAIL);
  await page.fill("#password", TEST_PASSWORD);
  await page.press("#password", "Enter");
}

try {
  // ---------- ENRÔLEMENT : choix de méthode ----------
  await loginStep();
  await page.waitForURL((u) => /connexion\/(configurer|verification)/.test(u.pathname), { timeout: 180000 });
  report("login → page configurer", new URL(page.url()).pathname === "/connexion/configurer", page.url());

  const pickerText = await page.locator("body").innerText();
  report(
    "écran de choix TOTP/email",
    pickerText.includes("Code par email") && pickerText.includes("Application d'authentification")
  );

  await page.getByRole("link", { name: /Code par email/ }).click();
  await page.waitForURL((u) => u.search.includes("methode=email"), { timeout: 180000 });
  report("page méthode email", new URL(page.url()).search.includes("methode=email"), page.url());

  // ---------- ENVOI DU CODE ----------
  await page.waitForTimeout(5000); // laisser hydrater React (site lent)
  await page.getByRole("button", { name: /Recevoir mon code par email/ }).click();
  await page.waitForSelector("text=envoyé à", { timeout: 180000 });
  report("code email envoyé (UI)", true);

  const sent = psql(
    `SELECT count(*) FROM mfa_email_codes WHERE "userId"='${TEST_USER_ID}';`
  );
  report("code stocké en base (hashé)", Number(sent) >= 1, `${sent} ligne(s)`);

  forceKnownCode();

  // ---------- CONFIRMATION ENRÔLEMENT ----------
  await page.fill("#email-code", KNOWN_CODE);
  await page.press("#email-code", "Enter");
  await page.waitForURL((u) => u.pathname === "/tableau-de-bord", { timeout: 180000 });
  report("activation MFA email → dashboard", true, page.url());

  const mfaState = psql(
    `SELECT "mfaEnabled" || '|' || COALESCE("mfaMethod"::text,'NULL') FROM users WHERE id='${TEST_USER_ID}';`
  );
  report("mfaEnabled=true, mfaMethod=EMAIL", mfaState === "t|EMAIL" || mfaState === "true|EMAIL", mfaState);

  // ---------- LOGIN SUIVANT : vérification email ----------
  await ctx.clearCookies();
  await loginStep();
  await page.waitForURL((u) => u.pathname === "/connexion/verification", { timeout: 180000 });
  const verifText = await page.locator("body").innerText();
  report(
    "page vérification = formulaire email",
    verifText.includes("code par email") || verifText.includes("par email"),
    page.url()
  );

  await page.waitForTimeout(5000); // laisser hydrater React (site lent)
  await page.getByRole("button", { name: /Recevoir mon code par email/ }).click();
  await page.waitForSelector("text=envoyé à", { timeout: 180000 });
  forceKnownCode();

  await page.fill("#email-code", KNOWN_CODE);
  await page.press("#email-code", "Enter");
  await page.waitForURL((u) => u.pathname === "/tableau-de-bord", { timeout: 180000 });
  report("login MFA email → dashboard", true, page.url());

  // ---------- AUDIT ----------
  const audits = psql(
    `SELECT string_agg(DISTINCT action, ', ') FROM audit_logs WHERE "entityId"='${TEST_USER_ID}' AND action LIKE 'auth.mfa%';`
  );
  report(
    "audit mfa tracé",
    audits.includes("auth.mfa_email_sent") &&
      audits.includes("auth.mfa_verified") &&
      audits.includes("auth.mfa_enabled"),
    audits
  );
} catch (e) {
  report("exécution", false, String(e).slice(0, 300));
  try {
    console.log("URL actuelle :", page.url());
  } catch {}
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} réussis\n`);
process.exit(failed.length ? 1 : 0);
