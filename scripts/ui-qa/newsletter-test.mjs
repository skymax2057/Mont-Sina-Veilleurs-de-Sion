export default async function run(page, ui) {
  await page.goto('https://veilleurs-de-sion.vercel.app/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(4000);
  const skip = page.locator('button[aria-label*="Passer"]').first();
  if (await skip.count()) { try { await skip.click({ timeout: 3000 }); } catch {} }
  await page.waitForTimeout(1500);
  // descendre au footer
  const email = page.locator('input[type="email"]').last();
  await email.scrollIntoViewIfNeeded();
  await email.fill('newsletter-test@veilleurs.test');
  await page.locator('button[type="submit"]', { hasText: /inscrire|subscribe/i }).last().click();
  await page.waitForTimeout(8000);
  const bodyText = await page.locator('footer').innerText();
  return { footerSnippet: bodyText.slice(0, 1200) };
}
