import { chromium } from "playwright";

const BASE = "https://veilleurs-de-sion.vercel.app";
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();

await page.goto(`${BASE}/galerie`, { waitUntil: "domcontentloaded", timeout: 90000 });
await page.waitForTimeout(4000);
const skip = page.locator('button[aria-label*="Passer"], button:has-text("Passer")').first();
if (await skip.count()) { try { await skip.click({ timeout: 2500 }); } catch {} }
await page.waitForTimeout(1500);

// Cliquer la première photo de la mosaïque
const thumb = page.locator('button[aria-label*="Agrandir"], button[aria-label*="Enlarge"]').first();
console.log("thumb count:", await page.locator('button[aria-label*="Agrandir"], button[aria-label*="Enlarge"]').count());
await thumb.click();
await page.waitForTimeout(2500);

// État du lightbox
const info = await page.evaluate(() => {
  const dlg = document.querySelector('[role="dialog"]');
  if (!dlg) return { dialog: false };
  const img = dlg.querySelector('img');
  const fig = dlg.querySelector('figure');
  const r = img?.getBoundingClientRect();
  return {
    dialog: true,
    imgSrc: img?.currentSrc ?? img?.src,
    natural: img ? { w: img.naturalWidth, h: img.naturalHeight } : null,
    complete: img?.complete,
    rect: r ? { w: r.width, h: r.height, top: r.top, left: r.left } : null,
    figureHTML: fig ? fig.outerHTML.slice(0, 400) : null,
    dlgHTML: dlg.innerHTML.slice(0, 600),
  };
});
console.log(JSON.stringify(info, null, 2));

// Screenshot du lightbox
await page.screenshot({ path: "scripts/ui-qa/galerie-lightbox.png" });
await browser.close();
