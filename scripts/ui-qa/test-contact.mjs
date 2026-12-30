// Test SMTP réel : soumet le formulaire public /contact.
// Variables : QA_NAME, QA_CHANNEL, QA_VALUE, QA_SUBJECT
export default async function run(page) {
  const base = new URL(page.url()).origin;
  await page.goto(`${base}/contact`, {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });
  await page.waitForSelector("#name", { timeout: 90000 });
  await page.waitForTimeout(4000); // hydratation

  await page.fill("#name", process.env.QA_NAME ?? "Test recette Phase 4");
  await page.selectOption("#channel", process.env.QA_CHANNEL ?? "EMAIL");
  await page.fill("#value", process.env.QA_VALUE ?? "recette@exemple.com");
  await page.fill(
    "#subject",
    process.env.QA_SUBJECT ?? "Test de recette — formulaire de contact (à supprimer)"
  );
  await page.check('input[name="consentContact"]');

  await page.getByRole("button", { name: /Envoyer|Soumettre|Envoyer le message/i }).click();

  const deadline = Date.now() + 60000;
  while (Date.now() < deadline) {
    const text = await page.locator("body").innerText();
    if (/bien été reçue|recontacterons|merci/i.test(text) && !/Envoyer le message/.test(text)) {
      return { ok: true, excerpt: text.slice(0, 300) };
    }
    const alert = page.locator('[role="alert"]');
    if (await alert.count()) {
      return { ok: false, error: await alert.first().innerText() };
    }
    await page.waitForTimeout(1500);
  }
  return { ok: false, error: "timeout", url: page.url() };
}
