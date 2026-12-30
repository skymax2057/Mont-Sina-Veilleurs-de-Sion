import { doLogin } from "./helpers.mjs";

// Parcours C — Personne → fiche → interaction → tâche → tableau de bord.
export default async function run(page) {
  const login = await doLogin(page);
  if (!login.ok) return { step: "login", ...login };
  const base = new URL(page.url()).origin;
  const out = {};

  // 1. Création de la fiche personne
  await page.goto(`${base}/personnes/nouveau`, {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });
  await page.waitForSelector("#preferredName", { timeout: 90000 });
  await page.waitForTimeout(4000);

  await page.fill("#preferredName", "Membre Test Recette");
  await page.selectOption("#contactChannel", "EMAIL");
  await page.fill("#contactValue", "recette-membre@exemple.com");
  await page.fill("#city", "Libreville");
  await page.fill("#source", "recette Phase 5");
  await page.check('input[name="consentContact"]');
  await page.getByRole("button", { name: /Créer la fiche/ }).click();

  await page.waitForURL(/\/personnes\/[A-Za-z0-9]+/, { timeout: 120000 });
  const personUrl = page.url();
  out.personUrl = personUrl;
  await page.waitForTimeout(3000);

  // 2. Interaction privée
  await page.selectOption("#itype", "visite");
  await page.fill(
    "#isummary",
    "Accueil à l'église — demande d'informations sur les cultes. Personne souriante, repart avec le programme."
  );
  await page.getByRole("button", { name: /Consigner l'interaction/ }).click();
  await page.waitForTimeout(4000);
  let text = await page.locator("body").innerText();
  out.interactionSaved = text.includes("Accueil à l'église");

  // 3. Tâche avec échéance
  await page.fill("#taskTitle", "Relancer pour confirmer la venue au culte");
  await page.fill("#dueAt", "2027-01-05T10:00");
  await page.selectOption("#priority", "NORMALE");
  // assigné à : première option non vide
  const opts = await page.locator('#assignedTo option').all();
  if (opts.length > 1) await page.selectOption("#assignedTo", { index: 1 });
  await page.getByRole("button", { name: /Ajouter la tâche/ }).click();
  await page.waitForTimeout(4000);
  text = await page.locator("body").innerText();
  out.taskSaved = text.includes("Relancer pour confirmer");
  out.openTasks = /Prochaines actions \(1\)/.test(text);

  // 4. Tableau de bord : la tâche doit y apparaître
  await page.goto(`${base}/tableau-de-bord`, {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });
  await page.waitForTimeout(4000);
  text = await page.locator("body").innerText();
  out.taskOnDashboard = text.includes("Relancer pour confirmer");

  return out;
}
