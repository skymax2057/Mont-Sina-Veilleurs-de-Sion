import { doLogin } from "./helpers.mjs";

// Vérifie qu'un texte apparaît sur une page après login.
// Variables : QA_PATH, QA_TEXT
export default async function run(page) {
  const login = await doLogin(page);
  if (!login.ok) return { step: "login", ...login };
  const base = new URL(page.url()).origin;
  const path = (process.env.QA_PATH ?? "tableau-de-bord").replace(/^\/+/, "");
  await page.goto(`${base}/${path}`, {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });
  await page.waitForTimeout(5000);
  const text = await page.locator("body").innerText();
  const needle = process.env.QA_TEXT ?? "";
  return { found: needle ? text.includes(needle) : null, url: page.url() };
}
