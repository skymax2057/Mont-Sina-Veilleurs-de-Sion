export default async function run(page) {
  await page.goto(
    "https://veilleurs-de-sion.vercel.app/evenements/la-nuit-de-la-traversee",
    { waitUntil: "domcontentloaded", timeout: 120000 }
  );
  await page.waitForTimeout(12000);
  const info = await page.evaluate(() => {
    const els = [...document.querySelectorAll("input,select,textarea,button")].map((e) => ({
      tag: e.tagName,
      id: e.id || null,
      name: e.name || null,
      type: e.type || null,
      visible: !!(e.offsetWidth || e.offsetHeight),
    }));
    return {
      url: location.href,
      hasFirstName: !!document.querySelector("#firstName"),
      hasEmail: !!document.querySelector("#email"),
      inscription: !!document.querySelector("#inscription"),
      forms: document.querySelectorAll("form").length,
      inputs: els.slice(0, 40),
    };
  });
  return info;
}
