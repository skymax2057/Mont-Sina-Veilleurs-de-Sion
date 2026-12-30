import { doLogin } from "./helpers.mjs";

// Phase 3 : crée les contenus réels (Recharge 7, Continuité des travaux, affiche POSTER)
// puis archive les 7 contenus de démonstration.
// Variables : QA_DEMO_IDS = JSON array des ids à archiver.

const DIR =
  "C:\\Users\\mboul\\Downloads\\Projet Mont - Sinaï Web\\Events & Annonces de SION\\WhatsApp Unknown 2026-12-30 at 6.45.05 PM";
const IMG = {
  recharge: `${DIR}\\WhatsApp Image 2026-12-30 at 6.42.29 PM.jpeg`,
  travaux: `${DIR}\\WhatsApp Image 2026-12-30 at 6.42.30 PM.jpeg`,
  nuitRouge: `${DIR}\\WhatsApp Image 2026-12-30 at 6.42.24 PM (1).jpeg`,
};
const COPY = "Visuel officiel Église Sion (C.I.M.P.)";

async function setCover(page, file, alt) {
  await page.setInputFiles("#media-file", file);
  await page.waitForTimeout(2000);
  await page.fill("#altText", alt);
  await page.fill("#copyrightNote", COPY);
}

async function createAndPublish(page, base, spec) {
  await page.goto(`${base}/contenus/nouveau`, {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });
  await page.waitForSelector("#title", { timeout: 90000 });
  await page.waitForTimeout(5000); // hydratation React

  await page.selectOption("#type", spec.type);
  if (spec.type === "EVENEMENT") {
    try {
      await page.waitForSelector("#startsAt", { timeout: 30000 });
    } catch {
      // hydratation incomplete : on re-sélectionne le type
      await page.selectOption("#type", spec.type);
      await page.waitForSelector("#startsAt", { timeout: 30000 });
    }
  }
  await page.fill("#title", spec.title);
  if (spec.category) await page.fill("#category", spec.category);
  if (spec.summary) await page.fill("#summary", spec.summary);
  if (spec.body) await page.fill("#body", spec.body);
  if (spec.type === "EVENEMENT") {
    await page.fill("#startsAt", spec.startsAt);
    if (spec.endsAt) await page.fill("#endsAt", spec.endsAt);
    if (spec.locationName) await page.fill("#locationName", spec.locationName);
    if (spec.locationAddress)
      await page.fill("#locationAddress", spec.locationAddress);
    if (spec.registration) await page.check('input[name="registrationEnabled"]');
    if (spec.capacity) await page.fill("#capacity", spec.capacity);
  }
  if (spec.expiresAt) await page.fill("#expiresAt", spec.expiresAt);
  if (spec.cover) await setCover(page, spec.cover.file, spec.cover.alt);

  await page.getByRole("button", { name: /Créer le brouillon/ }).click();
  // /contenus/nouveau matche aussi le motif : on exige un id ≠ "nouveau".
  await page.waitForURL(
    (u) => u.pathname.startsWith("/contenus/") && !u.pathname.endsWith("/nouveau"),
    { timeout: 180000 }
  );
  const detailUrl = page.url();
  const contentId = detailUrl.split("/contenus/")[1];
  await page.waitForTimeout(3000);

  const submitBtn = page.getByRole("button", { name: /Soumettre à validation/ });
  if (!(await submitBtn.count())) {
    return { title: spec.title, step: "submit", detailUrl, error: "bouton Soumettre absent" };
  }
  await submitBtn.click();
  await page.waitForTimeout(4000);

  const publishBtn = page.getByRole("button", { name: /^Publier$/ });
  if (!(await publishBtn.count())) {
    return { title: spec.title, step: "publish", detailUrl, error: "bouton Publier absent" };
  }
  await publishBtn.click();
  await page.waitForTimeout(4000);

  const bodyText = await page.locator("body").innerText();
  return {
    title: spec.title,
    contentId,
    detailUrl,
    published: /Publié/.test(bodyText),
  };
}

export default async function run(page) {
  const login = await doLogin(page);
  if (!login.ok) return { step: "login", ...login };
  const base = new URL(page.url()).origin;

  const results = { created: [], archived: [] };

  const specs = [
    {
      type: "EVENEMENT",
      title: "Recharge 7",
      category: "Retraite",
      summary:
        "Une semaine de recharge spirituelle, de louange et de restauration pour bien entrer dans la nouvelle saison.",
      body: "Le programme « Recharge 7 » revient du 9 au 15 août 2027 pour une semaine entière de recharge spirituelle à l'Église Sion.\n\nAu programme : temps de louange, d'enseignement, de prière et de communion fraternelle. Le programme détaillé sera communiqué prochainement.\n\nRendez-vous à l'Église Sion — MINDOUBE 2, Libreville.",
      // Saisie en UTC (serveur) : 09h→18h heure de Libreville.
      startsAt: "2027-08-09T08:00",
      endsAt: "2027-08-15T17:00",
      locationName: "Église Sion — MINDOUBE 2",
      locationAddress:
        "Quartier MINDOUBE 2, chez Diallo 2, derrière la pharmacie de MINDOUBE 2, Libreville, Gabon",
      cover: {
        file: IMG.recharge,
        alt: "Affiche « Recharge 7 » : batterie et éclair vert, programme du 9 au 15 août 2027",
      },
    },
    {
      type: "ANNONCE",
      title: "Continuité des travaux — reprise des cotisations",
      category: "Travaux de l'église",
      summary:
        "Appel aux matériaux (briques, ciment, sable, gravier) — total des travaux : 232 500 F. Les cotisations reprennent le dimanche 17 janvier 2027.",
      body: "Dans la continuité des travaux de l'église, nous lançons un appel aux matériaux : briques, ciment, sable et gravier.\n\nLe montant total des travaux s'élève à 232 500 F. Les cotisations reprennent dimanche 17 janvier 2027 — que chacun contribue selon ses moyens pour voir ces projets aboutir.\n\nRenseignements au secrétariat de l'église.",
      expiresAt: "2027-02-01T00:00",
      cover: {
        file: IMG.travaux,
        alt: "Affiche « Continuité des travaux » : matériaux de construction et reprise des cotisations le 17 janvier 2027",
      },
    },
    {
      type: "POSTER",
      title: "La Nuit de la Traversée",
      category: "Événement",
      summary:
        "Affiche officielle de « La Nuit de la Traversée » : une nuit de prière et de louange le 31 décembre de 20h à 05h, à Mindoubé 2.",
      body: "Affiche officielle de « La Nuit de la Traversée » — soirée de prière, de louange, de sketchs et de slam le 31 décembre de 20h00 à 05h00, à l'Église Sion, MINDOUBE 2.\n\nInscription ouverte — 100 places.",
      cover: {
        file: IMG.nuitRouge,
        alt: "Affiche « La Nuit de la Traversée » : drapés rouges et silhouette marchant vers une lumière, soirée du 31 décembre à Mindoubé 2",
      },
    },
    {
      type: "ANNONCE",
      title: "Culte du dimanche — 9h00",
      category: "Culte",
      summary:
        "Le culte du dimanche a lieu chaque semaine à 9h00 à l'Église Sion, MINDOUBE 2, Libreville.",
      body: "Le culte du dimanche a lieu chaque semaine à 9h00 à l'Église Sion — MINDOUBE 2, Libreville.\n\nAu programme : louange, adoration, proclamation de la Parole et moment de communion fraternelle. Venez nombreux avec votre famille et vos amis.",
      cover: {
        file: `${DIR}\\WhatsApp Image 2026-12-30 at 6.42.27 PM.jpeg`,
        alt: "Affiche « Dimanche Ciel ouvert » du 13 décembre 2026 avec Daniella NIANGUI",
      },
    },
  ];

  for (const spec of specs) {
    try {
      results.created.push(await createAndPublish(page, base, spec));
    } catch (e) {
      results.created.push({
        title: spec.title,
        error: String(e.message ?? e).slice(0, 250),
      });
    }
  }

  return { created: results.created };
}
