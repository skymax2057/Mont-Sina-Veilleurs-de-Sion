import { doLogin } from "./helpers.mjs";

// Suite du parcours D : doublon email + visibilité back-office + annulation.
export default async function run(page) {
  const out = {};
  const email = process.env.QA_REG_EMAIL ?? "recette-inscription@exemple.com";
  const EVENT_URL =
    "https://veilleurs-de-sion.vercel.app/evenements/la-nuit-de-la-traversee";

  // ---------- 1. Doublon : même email ----------
  await page.goto(EVENT_URL, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForSelector("#firstName", { timeout: 90000 });
  await page.waitForTimeout(4000);
  await page.fill("#firstName", "Test");
  await page.fill("#lastName", "Recette");
  await page.fill("#email", email);
  await page.check('input[name="consent"]');
  await page.getByRole("button", { name: /S'inscrire|Confirmer|Envoyer|M'inscrire/i }).click();
  await page.waitForTimeout(10000);
  const dupText = await page.locator("body").innerText();
  out.duplicateMessage = /déjà inscrit/i.test(dupText);

  // ---------- 2. Back-office ----------
  const login = await doLogin(page);
  if (!login.ok) return { ...out, step: "login", ...login };
  const base = new URL(page.url()).origin;

  await page.goto(`${base}/contenus`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(5000);
  // la 1re occurrence = l'événement (le POSTER a le même titre)
  const liens = page.getByRole("link", { name: /Nuit de la Traversée/i });
  const count = await liens.count();
  out.liensTrouves = count;
  // choisir le lien vers la page détail de l'événement : tester chacun
  let opened = false;
  for (let i = 0; i < count; i++) {
    await liens.nth(i).click();
    try {
      await page.waitForURL(/\/contenus\/[A-Za-z0-9]+/, { timeout: 60000 });
    } catch { continue; }
    await page.waitForTimeout(4000);
    const t = await page.locator("body").innerText();
    if (/Inscriptions|inscrit/i.test(t)) {
      opened = true;
      break;
    }
    // pas la bonne page : revenir à la liste
    await page.goto(`${base}/contenus`, { waitUntil: "domcontentloaded", timeout: 120000 });
    await page.waitForTimeout(4000);
  }
  out.adminPageOpened = opened;
  if (!opened) return out;

  const adminText = await page.locator("body").innerText();
  out.registrationVisible = /Test\s+Recette|recette-inscription@exemple\.com/i.test(adminText);

  const cancelBtn = page.getByRole("button", { name: /Annuler/i }).first();
  if (await cancelBtn.count()) {
    await cancelBtn.click();
    await page.waitForTimeout(6000);
    const after = await page.locator("body").innerText();
    out.cancelled = /ANNULE|Annulée|annulée/i.test(after);
  } else {
    out.cancelled = "bouton annulation non trouvé";
  }
  out.finalUrl = page.url();
  return out;
}
