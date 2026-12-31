import { chromium } from "playwright";

const BASE = "https://veilleurs-de-sion.vercel.app";
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();

await page.goto(`${BASE}/galerie`, { waitUntil: "domcontentloaded", timeout: 90000 });
await page.waitForTimeout(4000);
const skip = page.locator('button[aria-label*="Passer"], button:has-text("Passer")').first();
if (await skip.count()) { try { await skip.click({ timeout: 2500 }); } catch {} }
await page.waitForTimeout(1500);

await page.locator('button[aria-label*="Agrandir"], button[aria-label*="Enlarge"]').first().click();
await page.waitForTimeout(1500);

const info = await page.evaluate(() => {
  const dlg = document.querySelector('[role="dialog"]');
  if (!dlg) return { dialog: false };
  const chain = [];
  let el = dlg;
  while (el && el !== document.body) {
    const s = getComputedStyle(el);
    chain.push({
      tag: el.tagName.toLowerCase(),
      cls: (el.className || "").toString().slice(0, 90),
      position: s.position,
      transform: s.transform !== "none" ? s.transform.slice(0, 60) : null,
      filter: s.filter !== "none" ? s.filter : null,
      backdrop: s.backdropFilter !== "none" ? s.backdropFilter : null,
      perspective: s.perspective,
      willChange: s.willChange,
      contain: s.contain,
    });
    el = el.parentElement;
  }
  const d = getComputedStyle(dlg);
  return {
    dialog: true,
    dlgPosition: d.position,
    dlgTop: d.top,
    dlgHeight: d.height,
    chain,
  };
});
console.log(JSON.stringify(info, null, 2));
await browser.close();
