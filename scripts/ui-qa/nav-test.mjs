export default async function run(page, ui) {
  await page.setViewportSize({ width: 390, height: 844 });
  const out = {};
  await page.goto('https://veiteurs-de-sion.vercel.app/'.replace('veiteurs','veilleurs'), { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(5000);
  const skip = page.locator('button[aria-label*="Passer"]').first();
  if (await skip.count()) { try { await skip.click({ timeout: 3000 }); } catch {} }
  await page.waitForTimeout(1000);

  // Ouvrir le menu mobile
  await page.locator('button[aria-label*="navigation" i]').first().click();
  await page.waitForTimeout(900);

  // Cliquer le lien "Événements" du menu mobile via son href exact dans le panneau
  const menuLink = page.locator('a[href="/evenements"]').last();
  out.menuLinkCount = await page.locator('a[href="/evenements"]').count();
  const t0 = Date.now();
  try {
    await menuLink.click({ timeout: 8000 });
    await page.waitForTimeout(6000);
    out.result = { ms: Date.now() - t0, url: page.url(), h1: await page.locator('h1').first().textContent().catch(() => null) };
  } catch (e) {
    out.result = { error: String(e).slice(0, 200) };
  }
  return out;
}
