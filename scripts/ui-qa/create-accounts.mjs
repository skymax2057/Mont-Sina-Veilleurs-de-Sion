import { doLogin } from "./helpers.mjs";

// Crée les comptes via /administration (vrai parcours UI) puis attribue les rôles.
// Variable QA_ACCOUNTS : JSON [{name,email,role,password}]
// role = libellé exact affiché (ex. "Direction pastorale").
export default async function run(page) {
  const accounts = JSON.parse(process.env.QA_ACCOUNTS ?? "[]");
  if (!accounts.length) return { error: "QA_ACCOUNTS requis" };

  const login = await doLogin(page);
  if (!login.ok) return { step: "login", ...login };

  const base = new URL(page.url()).origin;
  const results = [];

  for (const acc of accounts) {
    const entry = { email: acc.email, name: acc.name, role: acc.role };
    try {
      // 1. Création du compte
      await page.goto(`${base}/administration`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("#email", { timeout: 20000 });
      await page.waitForTimeout(1500);
      await page.fill("#email", acc.email);
      await page.fill("#displayName", acc.name);
      await page.fill("#password", acc.password);
      await page.getByRole("button", { name: "Créer le compte" }).click();

      // Attendre que la ligne utilisateur apparaisse dans le tableau.
      const row = page.locator("tr", { hasText: acc.email }).first();
      await row.waitFor({ state: "visible", timeout: 30000 });
      entry.created = true;

      // 2. Attribution du rôle
      await row.locator("summary", { hasText: "Gérer" }).click();
      await page.waitForTimeout(500);
      const checkbox = row.locator("label", { hasText: acc.role }).locator('input[type="checkbox"]');
      await checkbox.check();
      await row
        .locator('form:has(input[name="roleIds"])')
        .getByRole("button", { name: "Enregistrer les rôles" })
        .click();
      await page.waitForTimeout(2500);

      // Vérification : le badge du rôle est visible dans la ligne.
      entry.roleAssigned = await row.getByText(acc.role, { exact: false }).count().then((n) => n > 0);
      results.push(entry);
    } catch (e) {
      entry.error = String(e.message ?? e).slice(0, 300);
      results.push(entry);
    }
  }

  return { results };
}
