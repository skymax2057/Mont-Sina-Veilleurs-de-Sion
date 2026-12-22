// Test E2E des formulaires déclenchant des emails (usage ponctuel).
// Usage : node scripts/test-forms-email.mjs
// - Formulaires publics : contact + inscription événement (données de test en base)
// - Back-office : session obtenue via le callback Auth.js (ticket MFA signé),
//   puis envoi d'un message interne et création d'un compte de test.
import { chromium } from "playwright";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const ADMIN_EMAIL = "mbouloumaxyoanr.2@gmail.com";
const ADMIN_ID = "cmxhgvxdr000p7umw7e2o9v5o";
const MARIE_ID = "cmxhgw0k1000q7umwvmcijkbw";

const env = Object.fromEntries(
  readFileSync(new URL("../.env", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    })
);
const AUTH_SECRET = env.AUTH_SECRET;

const b64url = (buf) =>
  Buffer.from(buf).toString("base64url");

function createMfaTicket(uid) {
  const payload = { uid, stage: "mfa", attempts: 0, exp: Date.now() + 10 * 60 * 1000 };
  const data = b64url(JSON.stringify(payload));
  const sig = createHmac("sha256", AUTH_SECRET).update(`mfa:${data}`).digest();
  return `${data}.${b64url(sig)}`;
}

async function getSessionCookie() {
  const csrfRes = await fetch(`${BASE}/api/auth/csrf`);
  const { csrfToken } = await csrfRes.json();
  const csrfCookies = (csrfRes.headers.getSetCookie?.() ?? [])
    .map((c) => c.split(";")[0])
    .join("; ");

  const body = new URLSearchParams({
    csrfToken,
    email: ADMIN_EMAIL,
    ticket: createMfaTicket(ADMIN_ID),
    callbackUrl: "/tableau-de-bord",
    json: "true",
  });
  const res = await fetch(`${BASE}/api/auth/callback/credentials`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      cookie: csrfCookies,
    },
    body,
  });
  const setCookies = res.headers.getSetCookie?.() ?? [];
  const session = setCookies
    .map((c) => c.split(";")[0])
    .find((c) => c.includes("authjs.session-token="));
  if (!session) throw new Error(`Pas de cookie de session (status ${res.status})`);
  const [name, ...rest] = session.split("=");
  return { name, value: rest.join("=") };
}

const results = [];
async function step(name, fn) {
  try {
    await fn();
    results.push(`OK   ${name}`);
  } catch (e) {
    results.push(`FAIL ${name} — ${e.message.split("\n")[0]}`);
  }
}

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();
page.setDefaultTimeout(60000);

const SKIP_PUBLIC = process.env.SKIP_PUBLIC === "1";

if (!SKIP_PUBLIC) {
await step("1. Formulaire contact public", async () => {
  await page.goto(`${BASE}/contact`, { waitUntil: "networkidle" });
  await page.fill("#name", "Test Email Playwright");
  await page.selectOption("#channel", "EMAIL");
  await page.fill("#value", "test.email.playwright@example.com");
  await page.fill("#subject", "Test automatisé — formulaire contact");
  await page.fill("#callbackPreference", "Test E2E");
  await page.check('input[name="consentContact"]');
  await page.locator("form:has(#name)").evaluate((f) => f.requestSubmit());
  await page.waitForSelector("text=Merci", { timeout: 30000 });
});

await step("2. Inscription événement (nuit-de-priere-2026)", async () => {
  await page.goto(`${BASE}/evenements/nuit-de-priere-2026`, { waitUntil: "networkidle" });
  await page.fill("#firstName", "Test");
  await page.fill("#lastName", "Email Playwright");
  await page.fill("#email", "test.email.playwright@example.com");
  await page.fill("#phone", "+24106000000");
  await page.fill("#guests", "1");
  await page.fill("#message", "Inscription test E2E");
  await page.check('input[name="consent"]');
  await page.locator("form:has(#firstName)").evaluate((f) => f.requestSubmit());
  await page.waitForSelector("text=Inscription confirmée", { timeout: 30000 });
});
}

const session = await getSessionCookie().catch((e) => ({ error: e.message }));
if (session.error) {
  results.push(`FAIL 0. Session Auth.js — ${session.error}`);
} else {
  results.push("OK   0. Session Auth.js (cookie injecté)");
  await context.addCookies([
    {
      name: session.name,
      value: session.value,
      domain: new URL(BASE).hostname,
      path: "/",
      secure: session.name.startsWith("__Secure-"),
      sameSite: "Lax",
    },
  ]);

  await step("3. Message interne → Marie Accueil", async () => {
    await page.goto(`${BASE}/messages/rediger`, { waitUntil: "networkidle" });
    await page.selectOption("#recipientId", MARIE_ID);
    await page.fill("#subject", "Test email — message interne");
    await page.fill("#body", "Ceci est un message de test E2E pour vérifier l'envoi d'email.");
    await page.locator("form:has(#recipientId)").evaluate((f) => f.requestSubmit());
    await page.waitForURL(/\/messages\?envoye=1/, { timeout: 30000 });
  });

  await step("4. Création compte utilisateur (admin)", async () => {
    await page.goto(`${BASE}/administration`, { waitUntil: "networkidle" });
    await page.fill("#email", "test.bot.email@example.com");
    await page.fill("#displayName", "Compte Test Email");
    await page.fill("#password", "TestEmail2026!");
    await page.locator("form:has(#email)").evaluate((f) => f.requestSubmit());
    await page.waitForURL(/\/administration/, { timeout: 30000 });
    await page.waitForTimeout(2000);
  });
}

await browser.close();
console.log(results.join("\n"));
