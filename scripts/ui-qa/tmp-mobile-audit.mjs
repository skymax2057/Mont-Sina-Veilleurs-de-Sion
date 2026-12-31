import { chromium } from "playwright";
const BASE = "https://veilleurs-de-sion.vercel.app";
const PAGES = ["/", "/a-propos", "/evenements", "/annonces", "/galerie", "/contact", "/faq"];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();

const AUDIT = `(() => {
  const out = { wideEls: [], tinyTargets: [], clippedText: [], hugeText: [] };
  const vw = window.innerWidth;
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.top < innerHeight * 3;
  };
  // Éléments dépassant du viewport (même sans scroll horizontal)
  document.querySelectorAll('*').forEach((el) => {
    if (!vis(el)) return;
    const r = el.getBoundingClientRect();
    if (r.right > vw + 4 || r.left < -4) {
      const cls = (el.className || '').toString().slice(0, 80);
      if (!out.wideEls.find(w => w.cls === cls)) out.wideEls.push({ cls, left: Math.round(r.left), right: Math.round(r.right), tag: el.tagName });
    }
  });
  // Cibles tactiles < 40px
  document.querySelectorAll('a[href], button').forEach((el) => {
    if (!vis(el)) return;
    const r = el.getBoundingClientRect();
    if ((r.width < 40 || r.height < 40) && r.width > 0) {
      out.tinyTargets.push({ tag: el.tagName, w: Math.round(r.width), h: Math.round(r.height), label: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40) });
    }
  });
  // Texte tronqué horizontalement (scrollWidth > clientWidth sans ellipsis prévu)
  document.querySelectorAll('h1,h2,h3,p,span,a,button,td,th,label').forEach((el) => {
    if (!vis(el)) return;
    if (el.scrollWidth > el.clientWidth + 4 && el.clientWidth > 0) {
      const cs = getComputedStyle(el);
      if (cs.overflow !== 'hidden' && cs.textOverflow !== 'ellipsis') {
        out.clippedText.push({ tag: el.tagName, text: (el.textContent || '').trim().slice(0, 50), sw: el.scrollWidth, cw: el.clientWidth });
      }
    }
  });
  // Très gros textes susceptibles de déborder visuellement
  document.querySelectorAll('h1,h2').forEach((el) => {
    if (!vis(el)) return;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs > 44) out.hugeText.push({ tag: el.tagName, fs, text: (el.textContent || '').trim().slice(0, 40) });
  });
  out.wideEls = out.wideEls.slice(0, 15);
  out.tinyTargets = out.tinyTargets.slice(0, 15);
  out.clippedText = out.clippedText.slice(0, 15);
  out.hugeText = out.hugeText.slice(0, 10);
  return out;
})()`;

for (const p of PAGES) {
  try {
    await page.goto(BASE + p, { waitUntil: "domcontentloaded", timeout: 90000 });
    await page.waitForTimeout(3200);
    const skip = page.locator('button[aria-label*="Passer"], button:has-text("Passer")').first();
    if (await skip.count()) { try { await skip.click({ timeout: 2000 }); } catch {} }
    await page.waitForTimeout(900);
    // scroller pour révéler les sections animées
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } window.scrollTo(0, 0); });
    await page.waitForTimeout(600);
    const r = await page.evaluate(AUDIT);
    console.log(`\n=== ${p} ===`);
    if (r.wideEls.length) console.log("LARGE:", JSON.stringify(r.wideEls));
    if (r.tinyTargets.length) console.log("PETITES CIBLES:", JSON.stringify(r.tinyTargets));
    if (r.clippedText.length) console.log("TEXTE COUPE:", JSON.stringify(r.clippedText));
    if (r.hugeText.length) console.log("GROS TEXTE:", JSON.stringify(r.hugeText));
    if (!r.wideEls.length && !r.tinyTargets.length && !r.clippedText.length && !r.hugeText.length) console.log("OK");
  } catch (e) {
    console.log(`\n=== ${p} === ERREUR ${String(e).slice(0, 120)}`);
  }
}
await browser.close();
