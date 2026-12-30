import { doLogin } from "./helpers.mjs";

// Publie un contenu A_VALIDER via sa page détail.
// Variable : QA_CONTENT_ID
export default async function run(page) {
  const login = await doLogin(page);
  if (!login.ok) return { step: "login", ...login };
  const base = new URL(page.url()).origin;
  const id = process.env.QA_CONTENT_ID;
  if (!id) return { error: "QA_CONTENT_ID requis" };

  await page.goto(`${base}/contenus/${id}`, {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });
  await page.waitForTimeout(5000);

  const btn = page.getByRole("button", { name: /^Publier$/ });
  if (!(await btn.count())) {
    const text = await page.locator("body").innerText();
    return { error: "bouton Publier absent", excerpt: text.slice(0, 500) };
  }
  await btn.click();
  await page.waitForTimeout(6000);

  const text = await page.locator("body").innerText();
  return { id, published: /Publié/.test(text), url: page.url() };
}
