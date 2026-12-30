import { chromium } from "playwright";

const BASE = "https://veilleurs-de-sion.vercel.app";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
page.setDefaultTimeout(120000);
page.on("console", (m) => { if (m.type() === "error") console.log("[console.error]", m.text().slice(0, 200)); });
page.on("pageerror", (e) => console.log("[pageerror]", String(e).slice(0, 300)));

await page.goto(`${BASE}/connexion`, { waitUntil: "domcontentloaded" });
await page.waitForSelector("#email", { timeout: 120000 });
await page.fill("#email", "mbouloumaxyoanr.2+mfatest@gmail.com");
await page.fill("#password", "MfaTest572000");
await page.press("#password", "Enter");
for (let i = 0; i < 24; i++) {
  await page.waitForTimeout(5000);
  console.log(`t=${(i + 1) * 5}s url=${page.url()}`);
  if (!page.url().includes("/connexion")) break;
}
const text = await page.locator("body").innerText().catch(() => "(pas de body)");
console.log("BODY:", text.slice(0, 600));
await browser.close();
