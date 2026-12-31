#!/usr/bin/env node
/**
 * Audit accessibilité automatique des pages publiques.
 * Usage : node scripts/a11y-check.mjs [baseUrl]
 * Détecte : images sans alt, boutons/liens sans nom accessible,
 * champs sans label, absence de h1, html sans lang, skip-link manquant.
 */
import { chromium } from "playwright";

const BASE = process.argv[2] ?? "https://veilleurs-de-sion.vercel.app";
const PAGES = [
  "/",
  "/a-propos",
  "/evenements",
  "/annonces",
  "/affiches",
  "/galerie",
  "/faq",
  "/contact",
  "/offline",
];

const AUDIT_FN = `(() => {
  const issues = [];
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  };
  const accName = (el) => {
    const al = el.getAttribute('aria-label');
    if (al && al.trim()) return true;
    const lb = el.getAttribute('aria-labelledby');
    if (lb && document.getElementById(lb)?.textContent.trim()) return true;
    return (el.textContent || '').trim().length > 0 || !!el.querySelector('img[alt]:not([alt=""])');
  };

  // 1. html lang
  if (!document.documentElement.lang) issues.push('html: attribut lang manquant');

  // 2. h1
  const h1s = [...document.querySelectorAll('h1')].filter(vis);
  if (h1s.length === 0) issues.push('a11y: aucun h1 visible');
  if (h1s.length > 1) issues.push('a11y: ' + h1s.length + ' h1 visibles');

  // 3. skip link
  const skip = [...document.querySelectorAll('a[href^="#"]')].some(a => /contenu|content|main/i.test(a.textContent + (a.getAttribute('aria-label')||'')));
  if (!skip) issues.push("a11y: lien d'évitement absent");

  // 4. images sans alt (hors décoratives aria-hidden)
  document.querySelectorAll('img').forEach((img) => {
    if (!vis(img)) return;
    if (img.closest('[aria-hidden="true"]')) return;
    if (!img.hasAttribute('alt')) issues.push('img sans alt: ' + (img.src.split('/').pop() || img.src).slice(0, 80));
  });

  // 5. boutons sans nom accessible
  document.querySelectorAll('button').forEach((b) => {
    if (!vis(b) || b.disabled) return;
    if (!accName(b)) issues.push('button sans nom: ' + b.outerHTML.slice(0, 100));
  });

  // 6. liens sans nom accessible
  document.querySelectorAll('a[href]').forEach((a) => {
    if (!vis(a)) return;
    if (!accName(a)) issues.push('lien sans nom: ' + a.outerHTML.slice(0, 100));
  });

  // 7. champs de formulaire sans label
  document.querySelectorAll('input:not([type=hidden]), select, textarea').forEach((f) => {
    if (!vis(f) || f.disabled || f.type === 'submit' || f.type === 'button') return;
    const id = f.id;
    const labelled = (id && document.querySelector('label[for="' + id + '"]')) ||
      f.closest('label') ||
      f.getAttribute('aria-label') ||
      f.getAttribute('aria-labelledby');
    if (!labelled) issues.push('champ sans label: ' + (f.name || f.type || f.tagName));
  });

  // 8. ordre des titres : pas de saut h1 -> h3
  const heads = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(vis).map(h => +h.tagName[1]);
  for (let i = 1; i < heads.length; i++) {
    if (heads[i] - heads[i-1] > 1) { issues.push('hiérarchie titres: h' + heads[i-1] + ' -> h' + heads[i]); break; }
  }

  return issues.slice(0, 30);
})()`;

async function dismissIntro(page) {
  const skip = page.locator('button[aria-label*="Passer"], button:has-text("Passer")').first();
  if (await skip.count()) {
    try { await skip.click({ timeout: 2500 }); } catch { /* intro peut être absente */ }
  }
  await page.waitForTimeout(800);
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();

let failures = 0;
for (const path of PAGES) {
  const url = BASE + path;
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 90000 });
    await page.waitForTimeout(3500);
    await dismissIntro(page);
    const issues = await page.evaluate(AUDIT_FN);
    const status = issues.length === 0 ? "OK  " : "FAIL";
    if (issues.length) failures++;
    console.log(`${status} ${path}`);
    issues.forEach((i) => console.log(`      - ${i}`));
  } catch (e) {
    failures++;
    console.log(`FAIL ${path} — ${String(e).slice(0, 140)}`);
  }
}

await browser.close();
console.log(failures === 0 ? "\nAucun problème d'accessibilité détecté." : `\n${failures} page(s) avec problèmes.`);
process.exit(failures === 0 ? 0 : 1);
