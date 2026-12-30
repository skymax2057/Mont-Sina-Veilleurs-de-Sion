import { totp } from "./totp.mjs";

/**
 * Connexion complète email + mot de passe + TOTP.
 * Variables d'environnement requises : QA_EMAIL, QA_PASSWORD, TOTP_SECRET.
 * À appeler sur une page déjà naviguée vers /connexion.
 * Le critère de succès est le cookie de session, pas seulement l'URL.
 */
export async function doLogin(page) {
  const email = process.env.QA_EMAIL;
  const password = process.env.QA_PASSWORD;
  const secret = process.env.TOTP_SECRET;
  if (!email || !password || !secret) {
    throw new Error("QA_EMAIL, QA_PASSWORD et TOTP_SECRET requis");
  }

  const hasSession = async () => {
    const base = new URL(page.url()).origin;
    return (await page.context().cookies(base)).some((c) =>
      c.name.includes("session-token")
    );
  };

  await page.fill("#email", email);
  await page.fill("#password", password);
  // Enter dans le champ mot de passe : plus fiable qu'un clic (intro/overlay).
  await page.press("#password", "Enter");

  await page.waitForURL(/connexion\/verification|tableau-de-bord/, {
    timeout: 30000,
  });
  if (!page.url().includes("/connexion/verification")) {
    return hasSession()
      ? { ok: true, url: page.url() }
      : { ok: false, url: page.url(), note: "pas de page MFA ni session" };
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const remain = 30 - (Math.floor(Date.now() / 1000) % 30);
    if (remain < 8) await page.waitForTimeout((remain + 1) * 1000);
    await page.fill('input[name="code"]', totp(secret));
    await page.press('input[name="code"]', "Enter");
    try {
      await page.waitForURL((u) => !u.pathname.includes("/connexion/verification"), {
        timeout: 30000,
      });
    } catch {
      /* retenter avec un code frais */
    }
    if (await hasSession()) {
      await page.waitForTimeout(1500);
      return { ok: true, url: page.url() };
    }
    if (!page.url().includes("/connexion/verification")) break;
  }
  return { ok: false, url: page.url(), note: "TOTP refusé" };
}
