import { chromium } from "playwright";

const BASE = "https://veilleurs-de-sion.vercel.app";
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
page.setDefaultTimeout(120000);
page.on("response", (r) => {
  if (r.request().method() === "POST") console.log("[POST]", r.url().slice(0, 120), r.status());
});
page.on("pageerror", (e) => console.log("[pageerror]", String(e).slice(0, 300)));

await page.goto(`${BASE}/connexion`, { waitUntil: "domcontentloaded" });
await page.waitForSelector("#email", { timeout: 120000 });
await page.fill("#email", "mbouloumaxyoanr.2+mfatest@gmail.com");
await page.fill("#password", "MfaTest572000");
await page.press("#password", "Enter");
await page.waitForURL((u) => u.pathname === "/connexion/verification", { timeout: 120000 });
console.log("sur verification");
await page.waitForTimeout(3000);

const btn = page.getByRole("button", { name: /Recevoir mon code par email/ });
console.log("bouton visible :", await btn.isVisible());
await btn.click();
console.log("clic fait, attente 60s…");
for (let i = 0; i < 12; i++) {
  await page.waitForTimeout(5000);
  const text = await page.locator("body").innerText();
  const btnText = await btn.innerText().catch(() => "?");
  console.log(`t=${(i + 1) * 5}s btn="${btnText}" | extrait: ${text.slice(0, 300).replace(/\n/g, " | ")}`);
  if (text.includes("envoyé à") || btnText.includes("Renvoyer")) break;
}
await browser.close();
