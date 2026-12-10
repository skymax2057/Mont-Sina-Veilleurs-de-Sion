import type { ReactNode } from "react";
import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
import { IntroLoader } from "@/components/shared/intro-loader";
import { SkipLink } from "@/components/shared/skip-link";
import { ContactFab } from "@/components/shared/contact-fab";
import { InstallPrompt } from "@/components/shared/install-prompt";
import { OfflineBanner } from "@/components/shared/offline-banner";
import { getI18n } from "@/lib/i18n";

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const { t } = await getI18n();
  return (
    <div className="flex min-h-screen flex-col">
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
