import { doLogin } from "./helpers.mjs";

export default async function run(page) {
  const login = await doLogin(page);
  if (!login.ok) return login;
  const bodyText = await page.locator("body").innerText();
  return {
    ok: true,
    url: login.url,
    dashboard: bodyText.includes("Bonjour"),
    excerpt: bodyText.slice(0, 200),
  };
}
