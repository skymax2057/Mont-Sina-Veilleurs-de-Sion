// Recette E2E complète — Veilleurs de Sion.
// Couvre : pages publiques, i18n, formulaire de contact, inscription événement,
// connexion MFA (TOTP), permissions par rôle, fiche personne, messagerie, upload média.
// Prérequis : serveur démarré (npm start / npm run dev) + base seedée.
// Usage : node --env-file=.env --import tsx scripts/e2e.ts
//   BASE_URL=http://localhost:3000 par défaut.

import { chromium, type Browser, type Page } from "playwright";
import { TOTP, Secret } from "otpauth";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import { decryptSecret, encryptSecret } from "../lib/crypto";
import { generateTotpSecret } from "../lib/mfa";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
// Compte admin dédié aux tests : provisionné par la suite elle-même,
// indépendant des identifiants réels (mot de passe admin personnalisé, etc.).
const ADMIN_EMAIL = "e2e-admin@test.local";
const ADMIN_PASSWORD = "E2eAdmin2026!";
const EQUIPE_EMAIL = process.env.SEED_EQUIPE_EMAIL ?? "equipe@veilleurs-de-sion.local";
const EQUIPE_PASSWORD = process.env.SEED_EQUIPE_PASSWORD ?? "Equipe2026!";
const MARK = `E2E-${Date.now()}`;

let passed = 0;
let failed = 0;
const failures: string[] = [];
const pageErrors: string[] = [];

async function check(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`  ✅ ${name}`);
  } catch (e) {
    failed++;
    const msg = e instanceof Error ? e.message : String(e);
    failures.push(`${name}: ${msg}`);
    console.log(`  ❌ ${name} — ${msg}`);
  }
}

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}

function watch(page: Page) {
  page.on("pageerror", (e) => pageErrors.push(`${page.url()} :: ${e.message}`));
}

function totp(secretB32: string): string {
  return new TOTP({
    issuer: "Veilleurs de Sion",
    label: "e2e",
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: Secret.fromBase32(secretB32),
  }).generate();
}

async function secretOf(email: string): Promise<string> {
  const u = await prisma.user.findUniqueOrThrow({ where: { email } });
  assert(u.mfaSecret, `${email} : pas de secret MFA`);
  return decryptSecret(u.mfaSecret);
}

async function login(page: Page, email: string, password: string) {
  await page.goto(`${BASE}/connexion`);
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.locator('button[type="submit"]').click();
}

// ---------------------------------------------------------------------------

async function main() {
  console.log(`\nRecette E2E — ${BASE} — marqueur ${MARK}\n`);

  // Données de référence
  const published = await prisma.content.findMany({
    where: {
      status: "PUBLIE",
      archivedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    select: { slug: true, type: true, id: true },
  });
  const slugOf = (t: string) => published.find((c) => c.type === t)?.slug;
  const eventSlug = slugOf("EVENEMENT");
  const eventWithReg = await prisma.event.findFirst({
    where: { registrationEnabled: true, status: "PLANIFIE", content: { status: "PUBLIE" } },
    include: { content: { select: { slug: true } } },
  });
  const regSlug = eventWithReg?.content.slug;
  const acc = await prisma.userRole.findFirst({
    where: { role: { code: "ACCUEILLANT" }, user: { status: "ACTIF" } },
    include: { user: true },
  });
  assert(acc, "aucun ACCUEILLANT actif en base");

  // Provisionne (ou réinitialise) le compte admin de test avec MFA actif.
  const adminRole = await prisma.role.findUniqueOrThrow({ where: { code: "ADMINISTRATEUR" } });
  const e2ePasswordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const e2eMfaSecret = generateTotpSecret();
  const e2eAdmin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: {
      passwordHash: e2ePasswordHash,
      mfaSecret: encryptSecret(e2eMfaSecret),
      mfaEnabled: true,
      status: "ACTIF",
    },
    create: {
      email: ADMIN_EMAIL,
      displayName: "Admin E2E",
      passwordHash: e2ePasswordHash,
      mfaSecret: encryptSecret(e2eMfaSecret),
      mfaEnabled: true,
    },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: e2eAdmin.id, roleId: adminRole.id } },
    update: {},
    create: { userId: e2eAdmin.id, roleId: adminRole.id },
  });

  const browser: Browser = await chromium.launch();

  // ==================== 1. FRONT PUBLIC ====================
  console.log("— Pages publiques —");
  const pubCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const pub = await pubCtx.newPage();
  watch(pub);

  const publicPaths = [
    "/", "/a-propos", "/galerie", "/contact", "/faq",
    "/annonces", "/evenements", "/affiches", "/connexion",
  ];
  if (slugOf("ANNONCE")) publicPaths.push(`/annonces/${slugOf("ANNONCE")}`);
  if (eventSlug) publicPaths.push(`/evenements/${eventSlug}`);
  if (regSlug) publicPaths.push(`/evenements/${regSlug}`);
  if (slugOf("POSTER")) publicPaths.push(`/affiches/${slugOf("POSTER")}`);

  for (const p of publicPaths) {
    await check(`GET ${p} → 200`, async () => {
      const res = await pub.goto(`${BASE}${p}`, { waitUntil: "domcontentloaded" });
      assert(res?.status() === 200, `statut ${res?.status()}`);
    });
  }

  await check("GET /inexistant → 404", async () => {
    const res = await pub.goto(`${BASE}/cette-page-nexiste-pas-e2e`);
    assert(res?.status() === 404, `statut ${res?.status()}`);
  });

  await check("i18n : bascule EN puis FR", async () => {
    await pub.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
    await pub.locator('button:has-text("EN")').first().click();
    // La bascule se fait via server action + redirect client : on attend que
    // le bouton EN soit marqué actif, puis le cookie NEXT_LOCALE.
    await pub.waitForSelector('button[aria-pressed="true"]:has-text("EN")', {
      timeout: 10000,
    });
    let cookieOk = false;
    for (let i = 0; i < 20 && !cookieOk; i++) {
      const cookies = await pubCtx.cookies(BASE);
      cookieOk = cookies.some((c) => c.name === "NEXT_LOCALE" && c.value === "en");
      if (!cookieOk) await pub.waitForTimeout(250);
    }
    const htmlEn = await pub.content();
    assert(/Welcome to Veilleurs/i.test(htmlEn), "contenu anglais attendu après bascule EN");
    assert(cookieOk, "cookie NEXT_LOCALE=en absente");
    await pub.locator('button:has-text("FR")').first().click();
    await pub.waitForTimeout(800);
  });

  await check("Mobile 375px : pas de débordement horizontal (/ et /contact)", async () => {
    await pub.setViewportSize({ width: 375, height: 800 });
    for (const p of ["/", "/contact"]) {
      await pub.goto(`${BASE}${p}`, { waitUntil: "domcontentloaded" });
      const overflow = await pub.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      assert(overflow <= 2, `${p} déborde de ${overflow}px à 375px`);
    }
    await pub.setViewportSize({ width: 1280, height: 900 });
  });

  await check("Thème : bascule jour/nuit + persistance localStorage", async () => {
    await pub.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
    const hasDark = () =>
      pub.evaluate(() => document.documentElement.classList.contains("dark"));
    const initial = await hasDark();
    await pub.locator('button[aria-label*="thème" i], button[title*="Thème"]').first().click();
    await pub.waitForTimeout(300);
    assert((await hasDark()) !== initial, "le thème n'a pas basculé");
    await pub.reload({ waitUntil: "domcontentloaded" });
    assert((await hasDark()) !== initial, "le thème n'est pas persisté après reload");
    const stored = await pub.evaluate(() => window.localStorage.getItem("vs-theme"));
    assert(stored === "dark" || stored === "light", `vs-theme invalide : ${stored}`);
    // Remet dans l'état initial pour ne pas impacter les tests suivants.
    if ((await hasDark()) === initial) {
      await pub.locator('button[aria-label*="thème" i], button[title*="Thème"]').first().click();
      await pub.waitForTimeout(200);
    }
  });

  // ==================== 2. FORMULAIRE DE CONTACT ====================
  console.log("— Formulaire de contact —");
  const contactName = `${MARK} Visiteur`;
  const contactSubject = `Demande test ${MARK}`;

  await check("Contact : soumission valide → succès + données en base", async () => {
    await pub.goto(`${BASE}/contact`, { waitUntil: "domcontentloaded" });
    await pub.locator("#name").fill(contactName);
    await pub.locator("#channel").selectOption("EMAIL");
    await pub.locator("#value").fill("e2e.visiteur@test.local");
    await pub.locator("#subject").fill(contactSubject);
    await pub.locator("#callbackPreference").fill("soir");
    await pub.locator('input[name="consentContact"]').check();
    await pub.locator('input[name="consentNews"]').check();
    await pub.locator('form:has(#name) button[type="submit"]').click();
    await pub.waitForSelector("text=recontacterons", { timeout: 15000 });

    const person = await prisma.person.findFirst({
      where: { preferredName: contactName },
      include: { consentRecords: true, followUpTasks: true, assignedTo: { include: { userRoles: { include: { role: true } } } } },
    });
    assert(person, "Person non créée");
    assert(person.source === "formulaire-public", `source=${person.source}`);
    assert(person.pastoralStatus === "NOUVEAU", `statut=${person.pastoralStatus}`);
    assert(person.consentStatus === "DONNE", "consentement non enregistré");
    assert(person.assignedToId === acc.user.id, "non assigné au premier ACCUEILLANT");
    assert(person.followUpTasks.length === 1, "tâche de qualification absente");
    assert(person.consentRecords.some((c) => c.purpose === "RECONTACT" && c.status === "DONNE"), "ConsentRecord RECONTACT absent");

    const notif = await prisma.notification.findFirst({
      where: { type: "person.new_contact", entityId: person.id },
    });
    assert(notif?.recipientId === acc.user.id, "notification accueil absente");

    const audit = await prisma.auditLog.findFirst({
      where: { action: "contact_request.received", entityId: person.id },
    });
    assert(audit, "audit contact_request.received absent");
    const meta = JSON.stringify(audit.metadata);
    assert(!meta.includes(contactName) && !meta.includes("e2e.visiteur"), "PII dans les métadonnées d'audit");
  });

  await check("Contact : sans consentement → refusé, aucune Person", async () => {
    const name = `${MARK} SansConsentement`;
    await pub.goto(`${BASE}/contact`, { waitUntil: "domcontentloaded" });
    await pub.locator("#name").fill(name);
    await pub.locator("#channel").selectOption("EMAIL");
    await pub.locator("#value").fill("e2e.sansconsent@test.local");
    await pub.locator("#subject").fill("Test sans consentement");
    await pub.locator('form:has(#name) button[type="submit"]').click();
    await pub.waitForTimeout(1500);
    const person = await prisma.person.findFirst({ where: { preferredName: name } });
    assert(!person, "Person créée malgré l'absence de consentement");
  });

  // ==================== 3. INSCRIPTION ÉVÉNEMENT ====================
  console.log("— Inscription événement —");
  const regEmail = `e2e.inscription.${Date.now()}@test.local`;

  if (!regSlug) {
    console.log("  ⚠️  Aucun événement avec inscription activée — tests D ignorés");
  } else {
    await check("Inscription : soumission → CONFIRME + notification + audit", async () => {
      await pub.goto(`${BASE}/evenements/${regSlug}`, { waitUntil: "domcontentloaded" });
      await pub.locator("#firstName").fill("Test");
      await pub.locator("#lastName").fill("E2E Inscrit");
      await pub.locator("#email").fill(regEmail);
      await pub.locator("#phone").fill("+22900000000");
      await pub.locator("#guests").fill("1");
      await pub.locator("#message").fill(`Message test ${MARK}`);
      await pub.locator('input[name="consent"]').check();
      await pub.locator('form:has(#firstName) button[type="submit"]').click();
      await pub.waitForSelector("text=Inscription confirmée", { timeout: 15000 });

      const content = await prisma.content.findUniqueOrThrow({
        where: { slug: regSlug },
        include: { event: true },
      });
      const reg = await prisma.eventRegistration.findUnique({
        where: { eventId_email: { eventId: content.event!.id, email: regEmail } },
      });
      assert(reg?.status === "CONFIRME", "inscription non confirmée en base");
      assert(reg.guests === 1, `guests=${reg.guests}`);

      const notif = await prisma.notification.findFirst({
        where: { type: "event.registration", entityId: content.event!.id },
      });
      assert(notif, "notification event.registration absente");

      const audit = await prisma.auditLog.findFirst({
        where: { action: "event.registered", entityId: content.event!.id },
      });
      assert(audit, "audit event.registered absent");
      assert(!JSON.stringify(audit.metadata).includes(regEmail), "email dans les métadonnées d'audit");
    });

    await check("Inscription : doublon email → « déjà inscrit »", async () => {
      await pub.goto(`${BASE}/evenements/${regSlug}`, { waitUntil: "domcontentloaded" });
      await pub.locator("#firstName").fill("Test");
      await pub.locator("#lastName").fill("E2E Inscrit");
      await pub.locator("#email").fill(regEmail);
      await pub.locator("#guests").fill("0");
      await pub.locator('input[name="consent"]').check();
      await pub.locator('form:has(#firstName) button[type="submit"]').click();
      await pub.waitForSelector("text=déjà inscrit", { timeout: 15000 });
    });
  }

  // ==================== 4. AUTH + MFA ====================
  console.log("— Authentification MFA —");

  await check("Login : mauvais mot de passe → erreur", async () => {
    await login(pub, ADMIN_EMAIL, "mauvais-mot-de-passe");
    await pub.waitForSelector('p[role="alert"]', { timeout: 10000 });
    assert(pub.url().includes("/connexion"), "aurait dû rester sur /connexion");
  });

  const adminCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const admin = await adminCtx.newPage();
  watch(admin);

  await check("Login admin : mot de passe → TOTP → dashboard", async () => {
    await login(admin, ADMIN_EMAIL, ADMIN_PASSWORD);
    await admin.waitForURL("**/connexion/verification**", { timeout: 10000 });
    const secret = await secretOf(ADMIN_EMAIL);
    await admin.locator("#code").fill(totp(secret));
    await admin.locator('button[type="submit"]').click();
    await admin.waitForURL("**/tableau-de-bord**", { timeout: 15000 });
    await admin.waitForSelector("nav", { timeout: 10000 });
  });

  const DASH_PAGES = [
    "/tableau-de-bord", "/personnes", "/contenus", "/contenus/nouveau",
    "/administration", "/administration/audit", "/notifications",
    "/messages", "/messages/rediger", "/parametres/securite",
  ];
  for (const p of DASH_PAGES) {
    await check(`Dashboard ${p} → 200`, async () => {
      const res = await admin.goto(`${BASE}${p}`, { waitUntil: "domcontentloaded" });
      assert(res?.status() === 200, `statut ${res?.status()}`);
      assert(!admin.url().includes("/connexion"), "redirigé vers /connexion");
    });
  }

  // ==================== 5. FICHE PERSONNE ====================
  console.log("— Fiche personne —");
  let personId = "";
  await check("Fiche personne : interaction + tâche → base", async () => {
    const person = await prisma.person.findFirstOrThrow({
      where: { preferredName: contactName },
    });
    personId = person.id;
    await admin.goto(`${BASE}/personnes/${personId}`, { waitUntil: "domcontentloaded" });

    await admin.locator("#isummary").fill(`Interaction test ${MARK}`);
    await admin.locator('button:has-text("Consigner")').click();
    await admin.waitForTimeout(1500);
    const interaction = await prisma.interaction.findFirst({
      where: { personId, summary: { contains: MARK } },
    });
    assert(interaction, "interaction non enregistrée");

    const equipe = await prisma.user.findUniqueOrThrow({ where: { email: EQUIPE_EMAIL } });
    const tomorrow = new Date(Date.now() + 86400000);
    const due = tomorrow.toISOString().slice(0, 16);
    await admin.locator("#taskTitle").fill(`Tâche test ${MARK}`);
    await admin.locator("#dueAt").fill(due);
    await admin.locator("#assignedTo").selectOption(equipe.id);
    await admin.locator('button:has-text("Ajouter la tâche")').click();
    await admin.waitForTimeout(1500);

    const task = await prisma.followUpTask.findFirst({
      where: { personId, title: { contains: MARK } },
    });
    assert(task, "tâche non enregistrée");
    assert(task.assignedToId === equipe.id, "mauvaise assignation");
    const notif = await prisma.notification.findFirst({
      where: { type: "task.assigned", entityId: personId },
    });
    assert(notif?.recipientId === equipe.id, "notification task.assigned absente");
  });

  // ==================== 6. UPLOAD MÉDIA (API) ====================
  console.log("— Upload média —");
  const PNG_1PX = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64"
  );

  await check("POST /api/media/upload sans session → 401", async () => {
    const res = await fetch(`${BASE}/api/media/upload`, { method: "POST" });
    assert(res.status === 401, `statut ${res.status}`);
  });

  await check("POST /api/media/upload admin → 200 + MediaAsset", async () => {
    const res = await adminCtx.request.post(`${BASE}/api/media/upload`, {
      multipart: {
        file: { name: "e2e.png", mimeType: "image/png", buffer: PNG_1PX },
        altText: `Visuel test ${MARK}`,
        copyrightNote: "Test E2E",
      },
    });
    assert(res.status() === 200, `statut ${res.status} : ${await res.text()}`);
    const body = await res.json();
    assert(body.status === "success" && body.mediaId, `réponse ${JSON.stringify(body)}`);
    const media = await prisma.mediaAsset.findUnique({ where: { id: body.mediaId } });
    assert(media?.mimeType === "image/png", "MediaAsset absent ou mauvais mime");
  });

  // ==================== 7. COMPTE ÉQUIPE (permissions restreintes) ====================
  console.log("— Compte équipe (permissions) —");
  const equipeCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const equipePage = await equipeCtx.newPage();
  watch(equipePage);

  await check("Login equipe : MFA (config ou vérif selon état) → dashboard", async () => {
    await login(equipePage, EQUIPE_EMAIL, EQUIPE_PASSWORD);
    await equipePage.waitForURL(/\/connexion\/(verification|configurer)/, { timeout: 10000 });
    const url = equipePage.url();
    let secret: string;
    if (url.includes("/connexion/configurer")) {
      // 1ʳᵉ connexion : le secret TOTP est affiché en clair pour saisie manuelle.
      secret = (await equipePage.locator("code").first().textContent())?.trim() ?? "";
      assert(secret.length > 10, "secret MFA non affiché");
    } else {
      assert(url.includes("/connexion/verification"), `URL inattendue : ${url}`);
      secret = await secretOf(EQUIPE_EMAIL);
    }
    await equipePage.locator("#code").fill(totp(secret));
    await equipePage.locator('button[type="submit"]').click();
    await equipePage.waitForURL("**/tableau-de-bord**", { timeout: 15000 });
    const u = await prisma.user.findUniqueOrThrow({ where: { email: EQUIPE_EMAIL } });
    assert(u.mfaEnabled, "MFA non activé après configuration");
  });

  await check("Équipe : /administration → accès refusé", async () => {
    await equipePage.goto(`${BASE}/administration`);
    await equipePage.waitForLoadState("domcontentloaded");
    assert(
      equipePage.url().includes("acces-refuse") || equipePage.url().includes("/tableau-de-bord"),
      `URL inattendue : ${equipePage.url()}`
    );
  });

  await check("Équipe : /api/media/upload → 403", async () => {
    const res = await equipeCtx.request.post(`${BASE}/api/media/upload`, {
      multipart: {
        file: { name: "e2e.png", mimeType: "image/png", buffer: PNG_1PX },
        altText: `Visuel test ${MARK}`,
      },
    });
    assert(res.status() === 403, `statut ${res.status}`);
  });

  // ==================== 8. MESSAGERIE INTERNE ====================
  console.log("— Messagerie interne —");
  const msgSubject = `Message test ${MARK}`;
  await check("Message équipe → admin : envoi + notification + audit", async () => {
    const adminUser = await prisma.user.findUniqueOrThrow({ where: { email: ADMIN_EMAIL } });
    await equipePage.goto(`${BASE}/messages/rediger`, { waitUntil: "domcontentloaded" });
    await equipePage.locator("#recipientId").selectOption(adminUser.id);
    await equipePage.locator("#subject").fill(msgSubject);
    await equipePage.locator("#body").fill(`Corps du message test ${MARK}`);
    await equipePage.locator('button[type="submit"]:has-text("Envoyer")').click();
    await equipePage.waitForURL("**/messages?envoye=1**", { timeout: 15000 });

    const equipe = await prisma.user.findUniqueOrThrow({ where: { email: EQUIPE_EMAIL } });
    const msg = await prisma.message.findFirst({
      where: { senderId: equipe.id, subject: msgSubject },
    });
    assert(msg?.recipientId === adminUser.id, "message non enregistré");
    const notif = await prisma.notification.findFirst({
      where: { type: "message.new", entityId: msg!.id },
    });
    assert(notif?.recipientId === adminUser.id, "notification message.new absente");
    const audit = await prisma.auditLog.findFirst({
      where: { action: "message.sent", entityId: msg!.id },
    });
    assert(audit, "audit message.sent absent");
    assert(
      !JSON.stringify(audit!.metadata ?? {}).includes(msgSubject),
      "sujet du message dans les métadonnées d'audit"
    );
  });

  // ==================== BILAN ====================
  await check("Aucune erreur JS (pageerror) pendant toute la recette", async () => {
    assert(pageErrors.length === 0, `${pageErrors.length} erreur(s) :\n${pageErrors.slice(0, 5).join("\n")}`);
  });

  await browser.close();
  await prisma.$disconnect();

  console.log(`\n${passed} réussis, ${failed} échoués\n`);
  if (failed > 0) {
    console.log("Échecs :");
    failures.forEach((f) => console.log(`  - ${f}`));
    process.exit(1);
  }
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
