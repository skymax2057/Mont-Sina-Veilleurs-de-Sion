import { doLogin } from "./helpers.mjs";

// Crée l'événement « La Nuit de la Traversée » via /contenus/nouveau,
// puis soumet à validation et publie — teste tout le workflow.
export default async function run(page) {
  const login = await doLogin(page);
  if (!login.ok) return { step: "login", ...login };
  const base = new URL(page.url()).origin;

  // ---------- 1. Création du brouillon ----------
  await page.goto(`${base}/contenus/nouveau`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#title", { timeout: 25000 });
  await page.waitForTimeout(1500);

  await page.selectOption("#type", "EVENEMENT");
  await page.waitForSelector("#startsAt", { timeout: 10000 });

  await page.fill("#title", "La Nuit de la Traversée");
  await page.fill("#category", "Nuit de prière");
  await page.fill(
    "#summary",
    "Une nuit de prière et de communion fraternelle pour traverser vers la nouvelle année ensemble."
  );
  await page.fill(
    "#body",
    "À l'approche du nouvel an, l'Église Sion vous invite à « La Nuit de la Traversée » : une nuit de prière, de louange et de communion fraternelle pour entrer dans la nouvelle année sous la grâce de Dieu.\n\nAu programme : louange, temps de prière libre, intercession pour l'année à venir et moment de communion fraternelle.\n\nVeniez avec votre famille et vos amis — l'inscription est ouverte pour nous permettre de préparer votre accueil."
  );
  // Saisie en UTC : 22h Libreville = 21h UTC, 07h Libreville = 06h UTC.
  await page.fill("#startsAt", "2026-12-31T21:00");
  await page.fill("#endsAt", "2027-01-01T06:00");
  await page.fill("#locationName", "Église Sion — MINDOUBE 2");
  await page.fill(
    "#locationAddress",
    "Quartier MINDOUBE 2, chez Diallo 2, derrière la pharmacie de MINDOUBE 2, Libreville, Gabon"
  );
  await page.check('input[name="registrationEnabled"]');
  await page.fill("#capacity", "100");

  await page.getByRole("button", { name: /Créer le brouillon/ }).click();
  await page.waitForURL(/\/contenus\/[A-Za-z0-9]+/, { timeout: 30000 });
  const detailUrl = page.url();
  const contentId = detailUrl.split("/contenus/")[1];

  // ---------- 2. Soumettre à validation ----------
  await page.waitForTimeout(1500);
  const submitBtn = page.getByRole("button", { name: /Soumettre à validation/ });
  if (!(await submitBtn.count())) {
    return { step: "submit", detailUrl, error: "bouton Soumettre absent" };
  }
  await submitBtn.click();
  await page.waitForTimeout(3000);

  // ---------- 3. Publier ----------
  const publishBtn = page.getByRole("button", { name: /^Publier$/ });
  if (!(await publishBtn.count())) {
    const body = await page.locator("body").innerText();
    return { step: "publish", detailUrl, error: "bouton Publier absent", excerpt: body.slice(0, 400) };
  }
  await publishBtn.click();
  await page.waitForTimeout(3000);

  // ---------- 4. Vérifications ----------
  const bodyText = await page.locator("body").innerText();
  const historySection = bodyText.includes("Historique des statuts");
  const isPublished = /Publié/.test(bodyText);

  // Page publique
  await page.goto(`${base}/evenements`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2000);
  const publicPage = await page.locator("body").innerText();
  const onPublicList = publicPage.includes("La Nuit de la Traversée");

  return {
    contentId,
    detailUrl,
    isPublished,
    historySection,
    onPublicList,
    slug: detailUrl,
  };
}
