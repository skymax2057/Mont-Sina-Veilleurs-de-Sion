import { doLogin } from "./helpers.mjs";

// Upload batch de visuels via /medias — un fichier à la fois.
// Variable QA_UPLOADS : JSON [{file, alt, album, copyright}]
const DIR =
  "C:\\Users\\mboul\\Downloads\\Projet Mont - Sinaï Web\\Events & Annonces de SION\\WhatsApp Unknown 2026-12-30 at 6.45.05 PM";

export default async function run(page) {
  const uploads = JSON.parse(process.env.QA_UPLOADS ?? "[]");
  if (!uploads.length) return { error: "QA_UPLOADS requis" };

  const login = await doLogin(page);
  if (!login.ok) return { step: "login", ...login };

  const base = new URL(page.url()).origin;
  const results = [];

  for (const u of uploads) {
    const entry = { file: u.file.split("\\").pop(), alt: u.alt, album: u.album };
    try {
      await page.goto(`${base}/medias`, {
        waitUntil: "domcontentloaded",
        timeout: 120000,
      });
      await page.waitForSelector("#media-library-file", { timeout: 90000 });
      await page.waitForTimeout(5000);

      const filePath = u.file.includes(":\\") ? u.file : `${DIR}\\${u.file}`;
      const btnReady = () =>
        page.waitForFunction(
          () => {
            const btn = [...document.querySelectorAll("button")].find((b) =>
              b.textContent.includes("Envoyer le visuel")
            );
            return btn && !btn.disabled;
          },
          null,
          { timeout: 15000 }
        );
      await page.setInputFiles("#media-library-file", filePath);
      try {
        await btnReady();
      } catch {
        // hydratation React pas terminée : on re-sélectionne le fichier
        await page.setInputFiles("#media-library-file", filePath);
        await page.dispatchEvent("#media-library-file", "change");
        await btnReady();
      }

      await page.fill("#ml-alt", u.alt);
      if (u.copyright) await page.fill("#ml-copy", u.copyright);
      if (u.album) await page.selectOption("#ml-album", u.album);

      await page.getByRole("button", { name: /Envoyer le visuel/ }).click();

      const deadline = Date.now() + 90000;
      let outcome = null;
      while (Date.now() < deadline) {
        if (await page.getByText("Visuel ajouté.").count()) {
          outcome = "success";
          break;
        }
        const errs = await page.locator('[role="alert"]').allInnerTexts();
        const real = errs.find((t) => t.trim().length > 0);
        if (real) {
          outcome = `error: ${real}`;
          break;
        }
        await page.waitForTimeout(1000);
      }
      entry.result = outcome ?? "timeout";
      results.push(entry);
    } catch (e) {
      entry.error = String(e.message ?? e).slice(0, 250);
      results.push(entry);
    }
  }

  return { results };
}
