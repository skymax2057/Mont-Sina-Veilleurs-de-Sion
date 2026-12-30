// Test émulation : login MFA par email sur un compte DÉJÀ enrôlé
// (mfaEnabled=true, mfaMethod=EMAIL). Usage : node scripts/ui-qa/mfa-email-verify-test.mjs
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

function psql(sql) {
  return execSync(
    `docker exec -i synapse_postgres psql "${DBURL}" -t -A -c "${sql.replace(/"/g, '\\"')}"`,
    { encoding: "utf8" }
  ).trim();
}
function forceKnownCode() {
  const hash = createHash("sha256")
    .update(`mfa-email:${MFA_SECRET}:${TEST_USER_ID}:${KNOWN_CODE}`)
    .digest("hex");
  psql(
    `UPDATE mfa_email_codes SET "codeHash"='${hash}' WHERE id = (SELECT id FROM mfa_email_codes WHERE "userId"='${TEST_USER_ID}' ORDER BY "createdAt" DESC LIMIT 1);`
  );
}

const results = [];
const report = (n, ok, d = "") => {
  results.push(ok);
  console.log(`  ${ok ? "✅" : "❌"} ${n}${d ? ` — ${d}` : ""}`);
};

const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
page.setDefaultTimeout(180000);

try {
  await page.goto(`${BASE}/connexion`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#email", { timeout: 180000 });
  await page.fill("#email", TEST_EMAIL);
  await page.fill("#password", TEST_PASSWORD);
  await page.press("#password", "Enter");
  await page.waitForURL((u) => u.pathname === "/connexion/verification", { timeout: 180000 });
  report("login → vérification email", true, page.url());

  await page.waitForTimeout(5000); // laisser hydrater React (site lent)
  await page.getByRole("button", { name: /Recevoir mon code par email/ }).click();
  await page.waitForSelector("text=envoyé à", { timeout: 180000 });
  report("renvoi code depuis vérification", true);
  forceKnownCode();

  await page.fill("#email-code", KNOWN_CODE);
  await page.press("#email-code", "Enter");
  await page.waitForURL((u) => u.pathname === "/tableau-de-bord", { timeout: 180000 });
  report("code email → dashboard", true, page.url());

  const audits = psql(
    `SELECT string_agg(DISTINCT action, ', ') FROM audit_logs WHERE "entityId"='${TEST_USER_ID}' AND action LIKE 'auth.mfa%';`
  );
  report(
    "audit complet",
    audits.includes("auth.mfa_email_sent") && audits.includes("auth.mfa_verified"),
    audits
  );
} catch (e) {
  report("exécution", false, String(e).slice(0, 300));
  console.log("URL :", page.url());
} finally {
  await browser.close();
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} réussis\n`);
process.exit(failed ? 1 : 0);
