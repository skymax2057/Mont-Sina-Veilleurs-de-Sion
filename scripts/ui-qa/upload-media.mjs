import { doLogin } from "./helpers.mjs";

// Test Phase 1 : upload réel via /medias puis vérification sur /galerie.
// Variables : QA_EMAIL, QA_PASSWORD, TOTP_SECRET, QA_IMAGE (chemin absolu),
// QA_ALT, QA_ALBUM (equipe|evenements|priere|communaute ou vide).
export default async function run(page) {
  const login = await doLogin(page);
  if (!login.ok) return { step: "login", ...login };

  const base = new URL(page.url()).origin;
  await page.goto(`${base}/medias`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#media-library-file", { timeout: 20000 });

  const sessionCookie = (await page.context().cookies(base)).some((c) =>
    c.name.includes("session-token")
  );
  if (!sessionCookie) {
    return { step: "session", error: "cookie de session absent après /medias" };
  }

  // Laisser le temps à React de on, puis poser le fichier.
  await page.waitForTimeout(2000);
  await page.setInputFiles("#media-library-file", process.env.QA_IMAGE);
  // Attendre que React ait pris le fichier (bouton « Envoyer » activé).
  try {
    await page.waitForFunction(
      () => {
        const btn = [...document.querySelectorAll("button")].find((b) =>
          b.textContent.includes("Envoyer le visuel")
        );
        return btn && !btn.disabled;
      },
      null,
      { timeout: 15000 }
    );
  } catch {
    // Relancer un événement change au cas où l'hydratation était trop tôt.
    await page.dispatchEvent("#media-library-file", "change");
    await page.waitForFunction(
      () => {
        const btn = [...document.querySelectorAll("button")].find((b) =>
          b.textContent.includes("Envoyer le visuel")
        );
        return btn && !btn.disabled;
      },
      null,
      { timeout: 15000 }
    );
  }

  await page.fill("#ml-alt", process.env.QA_ALT ?? "Visuel de test recette");
  const album = process.env.QA_ALBUM;
  if (album) await page.selectOption("#ml-album", album);

  await page.getByRole("button", { name: /Envoyer le visuel/ }).click();

  // Attendre le résultat (succès ou erreur), XHR pouvant prendre un moment.
  const deadline = Date.now() + 90000;
  let outcome = null;
  while (Date.now() < deadline) {
    const ok = await page.getByText("Visuel ajouté.").count();
    if (ok) { outcome = "success"; break; }
    const err = await page.locator('[role="alert"]').allInnerTexts();
    const realErr = err.find((t) => t.trim().length > 0);
    if (realErr) { outcome = `error: ${realErr}`; break; }
    await page.waitForTimeout(1000);
  }
  if (!outcome) outcome = "timeout";

  // Vérification publique : la galerie doit afficher l'image Blob.
  await page.goto(`${base}/galerie`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);
  const gallery = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll("img")];
    return {
      blobImages: imgs.filter((i) => (i.src || i.currentSrc || "").includes("blob.vercel-storage")).length,
      altMatch: imgs.some((i) => (i.alt || "").includes("Visuel de test recette") || (i.alt || "").includes("Membre de l")),
      sampleSrc: imgs.map((i) => i.src || i.currentSrc).filter((s) => s.includes("blob")).slice(0, 3),
    };
  });

  return { upload: outcome, gallery };
}
