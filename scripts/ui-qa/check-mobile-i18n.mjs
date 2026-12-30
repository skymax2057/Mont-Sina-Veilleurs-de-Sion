// Recette globale : viewport mobile 375px (overflow horizontal) + bascule FR/EN.
export default async function run(page) {
  const out = {};
  const base = "https://veilleurs-de-sion.vercel.app";

  // ---------- Mobile 375px ----------
  await page.setViewportSize({ width: 375, height: 800 });
  const pages = ["/", "/evenements", "/annonces", "/galerie", "/contact"];
  out.mobile = {};
  for (const p of pages) {
    await page.goto(`${base}${p}`, { waitUntil: "domcontentloaded", timeout: 120000 });
    await page.waitForTimeout(4000);
    const metrics = await page.evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      innerW: window.innerWidth,
    }));
    out.mobile[p] = {
      scrollW: metrics.scrollW,
      overflow: metrics.scrollW > metrics.innerW + 2,
    };
  }

  // ---------- i18n FR → EN → FR ----------
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${base}/`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(4000);
  const frText = await page.locator("body").innerText();
  out.frHasFrench = /Événements|Annonces|Connexion/.test(frText);

  const enBtn = page.getByRole("button", { name: "EN", exact: true });
  if (await enBtn.count()) {
    await enBtn.first().click();
    await page.waitForTimeout(6000);
    const enText = await page.locator("body").innerText();
    out.enHasEnglish = /Events|Announcements|Log in|Contact/.test(enText);
    const frBtn = page.getByRole("button", { name: "FR", exact: true });
    if (await frBtn.count()) {
      await frBtn.first().click();
      await page.waitForTimeout(5000);
      const backText = await page.locator("body").innerText();
      out.backToFrench = /Événements|Annonces/.test(backText);
    } else {
      out.backToFrench = "bouton FR absent";
    }
  } else {
    out.enSwitch = "bouton EN absent";
  }

  return out;
}
