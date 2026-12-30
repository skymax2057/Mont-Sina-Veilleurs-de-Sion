import { doLogin } from "./helpers.mjs";

// Parcours D (reprise) : doublon email + visibilité back-office + annulation.
// Plus robuste : remplit les champs un par un avec attentes.
export default async function run(page) {
  const out = {};
  const email = process.env.QA_REG_EMAIL ?? "recette-inscription@exemple.com";
  const EVENT_URL =
    "https://veilleurs-de-sion.vercel.app/evenements/la-nuit-de-la-traversee";

  // ---------- 1. Doublon : même email ----------
  await page.goto(EVENT_URL, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForSelector("#email", { timeout: 120000 });
  await page.waitForTimeout(15000); // hydratation + streaming complet

  // Les champs sont non contrôlés : on les remplit via le DOM (plus robuste
  // que click+fill sur ce site lent), puis on soumet le formulaire.
  await page.evaluate((mail) => {
    const set = (id, v) => {
      const el = document.getElementById(id);
      if (!el) throw new Error(`champ ${id} absent`);
      el.value = v;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    };
    set("firstName", "Test");
    set("lastName", "Recette");
    set("email", mail);
    const consent = document.querySelector('input[name="consent"]');
    if (consent && !consent.checked) consent.click();
  }, email);
  await page.getByRole("button", { name: /S'inscrire|Confirmer|Envoyer|M'inscrire/i }).click();

  const deadline = Date.now() + 90000;
  let dupDone = false;
  while (Date.now() < deadline) {
    const text = await page.locator("body").innerText();
    if (/déjà inscrit/i.test(text)) {
      dupDone = true;
      break;
    }
    // si le formulaire a disparu sans message d'erreur, on capture l'état
    if (!(await page.locator("#email").count())) {
      out.formGone = true;
      break;
    }
    await page.waitForTimeout(2000);
  }
  out.duplicateMessage = dupDone;
  if (!dupDone && !out.formGone) {
    const t = await page.locator("body").innerText();
    out.dupExcerpt = t.slice(0, 400);
  }

  // ---------- 2. Back-office ----------
  const base = "https://veilleurs-de-sion.vercel.app";
  await page.goto(`${base}/connexion`, {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });
  await page.waitForSelector("#email", { timeout: 90000 });
  const login = await doLogin(page);
  if (!login.ok) return { ...out, step: "login", ...login };

  // id connu de l'événement via API publique
  const api = await page.request.get(`${base}/api/public/content?type=EVENEMENT`);
  const apiJson = await api.json();
  const ev = (apiJson.items ?? []).find((i) => i.slug === "la-nuit-de-la-traversee");
  if (!ev) return { ...out, error: "événement absent de l'API" };
  out.eventId = ev.id;

  await page.goto(`${base}/contenus/${ev.id}`, {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });
  await page.waitForTimeout(6000);
  const adminText = await page.locator("body").innerText();
  out.registrationVisible = /Test\s+Recette|recette-inscription@exemple\.com/i.test(adminText);
  out.hasInscriptionsCard = /Inscriptions/.test(adminText);

  const cancelBtn = page.getByRole("button", { name: /Annuler/i }).first();
  if (await cancelBtn.count()) {
    await cancelBtn.click();
    await page.waitForTimeout(6000);
    const after = await page.locator("body").innerText();
    out.cancelled = /ANNULE|Annulée|annulée/i.test(after);
  } else {
    out.cancelled = "bouton annulation non trouvé";
  }
  return out;
}
