import { doLogin } from "./helpers.mjs";

// Parcours D — Événement → inscription publique → vérification back-office → annulation.
// Variables : QA_REG_EMAIL (email du test, une seule inscription par email).
export default async function run(page) {
  const out = {};
  const email = process.env.QA_REG_EMAIL ?? "recette-inscription@exemple.com";

  // ---------- 1. Inscription publique ----------
  await page.goto(
    "https://veilleurs-de-sion.vercel.app/evenements/la-nuit-de-la-traversee",
    { waitUntil: "domcontentloaded", timeout: 120000 }
  );
  await page.waitForSelector("#firstName", { timeout: 90000 });
  await page.waitForTimeout(4000);

  // places restantes avant
  const before = await page.locator("body").innerText();
  const m = before.match(/(\d+)\s*(?:place|places|restante)/i);
  out.seatsBefore = m ? m[0] : null;

  await page.fill("#firstName", "Test");
  await page.fill("#lastName", "Recette");
  await page.fill("#email", email);
  await page.fill("#phone", "07401300000");
  await page.fill("#guests", "1");
  await page.fill("#message", "Inscription de recette Phase 5 — à annuler.");
  await page.check('input[name="consent"]');
  await page.getByRole("button", { name: /S'inscrire|Confirmer|Envoyer|M'inscrire/i }).click();

  const deadline = Date.now() + 90000;
  let confirmed = false;
  while (Date.now() < deadline) {
    const text = await page.locator("body").innerText();
    if (/confirmée|confirmé|inscription/i.test(text) && /Merci|confirm/i.test(text)) {
      confirmed = true;
      break;
    }
    const alert = page.locator('[role="alert"]');
    if (await alert.count()) {
      const t = await alert.first().innerText();
      if (t.trim()) return { step: "register", error: t };
    }
    await page.waitForTimeout(1500);
  }
  out.confirmed = confirmed;
  if (!confirmed) return out;

  // ---------- 2. Doublon : même email → « déjà inscrit » ----------
  await page.waitForTimeout(2000);
  await page.fill("#firstName", "Test");
  await page.fill("#lastName", "Recette");
  await page.fill("#email", email);
  await page.check('input[name="consent"]');
  await page.getByRole("button", { name: /S'inscrire|Confirmer|Envoyer|M'inscrire/i }).click();
  await page.waitForTimeout(8000);
  const dupText = await page.locator("body").innerText();
  out.duplicateHandled = /déjà inscrit|existe|déjà/i.test(dupText);

  // ---------- 3. Back-office : inscription visible + annulation ----------
  const login = await doLogin(page);
  if (!login.ok) return { ...out, step: "login", ...login };
  const base = new URL(page.url()).origin;

  // retrouver l'id du contenu via la page événements back-office
  await page.goto(`${base}/contenus`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(5000);
  const lien = page.getByRole("link", { name: /Nuit de la Traversée/i }).first();
  if (!(await lien.count())) return { ...out, error: "contenu introuvable dans /contenus" };
  await lien.click();
  await page.waitForURL(/\/contenus\/[A-Za-z0-9]+/, { timeout: 120000 });
  await page.waitForTimeout(4000);

  const adminText = await page.locator("body").innerText();
  out.registrationVisible = /Test\s+Recette|recette-inscription@exemple\.com/i.test(adminText);

  // annulation : le formulaire cancelRegistrationAction a un bouton — chercher « Annuler »
  const cancelBtn = page.getByRole("button", { name: /Annuler/i }).first();
  if (await cancelBtn.count()) {
    await cancelBtn.click();
    await page.waitForTimeout(5000);
    const after = await page.locator("body").innerText();
    out.cancelled = /ANNULE|Annulée|annulée/i.test(after);
  } else {
    out.cancelled = "bouton annulation non trouvé";
  }

  return out;
}
