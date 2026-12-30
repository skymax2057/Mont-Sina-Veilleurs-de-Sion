// Vérifie qu'un compte fraîchement créé passe l'étape mot de passe
// et arrive sur /connexion/configurer (première configuration MFA).
// Variables : QA_EMAIL, QA_PASSWORD.
export default async function run(page) {
  const email = process.env.QA_EMAIL;
  const password = process.env.QA_PASSWORD;
  if (!email || !password) return { error: "QA_EMAIL et QA_PASSWORD requis" };

  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.press("#password", "Enter");

  try {
    await page.waitForURL(/connexion\/(configurer|verification)|tableau-de-bord/, {
      timeout: 30000,
    });
  } catch {
    return { ok: false, url: page.url(), note: "pas de redirection après mot de passe" };
  }

  const url = page.url();
  const bodyText = await page.locator("body").innerText();
  const qrVisible = await page.locator("img").count();
  return {
    ok: url.includes("/connexion/configurer"),
    url,
    pageTitle: await page.title(),
    qrImages: qrVisible,
    hasQrText: /QR|code|authentification/i.test(bodyText),
    errorShown: /incorrect|désactivé|erreur/i.test(bodyText),
  };
}
