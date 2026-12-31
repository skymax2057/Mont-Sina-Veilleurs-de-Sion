import type { ReactNode } from "react";
import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
import { IntroLoader } from "@/components/shared/intro-loader";
import { SkipLink } from "@/components/shared/skip-link";
import { ContactFab } from "@/components/shared/contact-fab";
import { InstallPrompt } from "@/components/shared/install-prompt";
import { OfflineBanner } from "@/components/shared/offline-banner";
import { getI18n } from "@/lib/i18n";
import { JsonLd } from "@/components/shared/json-ld";
import { getSocialLinks } from "@/lib/social-links";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.AUTH_URL ??
  "http://localhost:3000"
).replace(/\/$/, "");

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const { t } = await getI18n();
  const sameAs = getSocialLinks()
    .map((l) => l.href)
    .filter((h) => h.startsWith("https://"));
  return (
    <div className="flex min-h-screen flex-col">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Church",
            name: "Église Sion — C.I.M.P",
            url: SITE_URL,
            logo: `${SITE_URL}/logo-sion.jpg`,
            address: {
              "@type": "PostalAddress",
              streetAddress: "Mindoubé 2",
              addressLocality: "Libreville",
              addressCountry: "GA",
            },
            ...(sameAs.length > 0 ? { sameAs } : {}),
          },
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "Veilleurs de Sion",
            url: SITE_URL,
            inLanguage: ["fr", "en"],
          },
        ]}
      />
      <IntroLoader />
      <SkipLink label={t.a11y.skipToContent} />
      <SiteHeader />
      <OfflineBanner label={t.pwa.offline} />
      <main id="contenu" className="flex-1">{children}</main>
      <SiteFooter />
      <ContactFab />
      <InstallPrompt
        install={t.pwa.install}
        description={t.pwa.installDesc}
        action={t.pwa.installAction}
        dismiss={t.pwa.installDismiss}
      />
    </div>
  );
}
