import type { Metadata } from "next";
import Image from "next/image";
import { Church, HeartHandshake, MessagesSquare, Phone, MessageCircle } from "lucide-react";
import { Reveal } from "@/components/shared/reveal";
import { Parallax } from "@/components/shared/parallax";
import { PageHero } from "@/components/shared/page-hero";
import { ContactForm } from "../contact-form";
import { Card, CardContent } from "@/components/ui/card";
import { getContactLinks } from "@/lib/contact-links";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.nav.contact,
    description:
      "Contactez l'équipe de l'Église Sion : horaires des cultes, localisation, accompagnement pastoral et formulaire de demande de recontact.",
  };
}

const INFO_ICONS = [Church, HeartHandshake, MessagesSquare];

export default async function ContactPage() {
  const { t } = await getI18n();
  const links = getContactLinks();
  const hasDirect = Boolean(links.telHref || links.whatsappHref);

  return (
    <>
      <PageHero
        eyebrow={t.contact.eyebrow}
        title={
          <>
            {t.contact.title1} <span className="text-gold-gradient">{t.contact.title2}</span>
          </>
        }
        description={t.contact.desc}
        listen
        image="/images/priere-espoir.jpg"
        imageClassName="opacity-30"
        crumbs={[
          { label: t.nav.accueil, href: "/" },
          { label: t.nav.contact },
        ]}
      />

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
          <Reveal className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              {t.contact.infos.map((info, i) => {
                const Icon = INFO_ICONS[i % INFO_ICONS.length];
                return (
                  <Card key={info.titre} className="card-premium border-0 bg-surface shadow-sm">
                    <CardContent className="p-5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-brand-navy-900/5 text-brand-navy-700 dark:bg-brand-gold-300/10 dark:text-brand-gold-300">
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <h2 className="mt-3 font-display text-base font-semibold text-ink-900">
                        {info.titre}
                      </h2>
                      <ul className="mt-2 space-y-1 text-sm text-ink-secondary">
                        {info.lignes.map((l) => (
                          <li key={l}>{l}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {hasDirect && (
              <Card className="card-premium border-brand-gold-500/30 bg-brand-gold-100/40 dark:bg-brand-gold-500/10">
                <CardContent className="p-5">
                  <h2 className="font-display text-base font-semibold text-ink-900">
                    {t.contact.directTitle}
                  </h2>
                  <p className="mt-1 text-sm text-ink-secondary">{t.contact.directDesc}</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {links.telHref && links.phone && (
                      <a
                        href={links.telHref}
                        className="inline-flex items-center gap-2 rounded-full bg-brand-navy-900 px-5 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-brand-navy-700"
                      >
                        <Phone className="size-4" aria-hidden />
                        {t.contact.call} · {links.phone}
                      </a>
                    )}
                    {links.whatsappHref && (
                      <a
                        href={links.whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5"
                      >
                        <MessageCircle className="size-4" aria-hidden />
                        {t.contact.whatsapp}
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="relative aspect-[16/9] overflow-hidden rounded-[1.75rem] bg-surface-100 shadow-premium">
              <Parallax speed={0.1} className="absolute -inset-y-[10%] inset-x-0">
                <Image
                  src="/images/annonce-lumiere.jpg"
                  alt={t.contact.imgAlt}
                  fill
                  className="scale-110 object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </Parallax>
              <div className="absolute inset-0 flex items-end bg-gradient-to-t from-brand-navy-900/80 to-transparent p-6">
                <p className="font-display text-lg text-white">{t.contact.citation}</p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <ContactForm labels={t.contactForm} />
            <p className="mt-4 text-center text-xs text-ink-secondary">{t.contact.note}</p>
          </Reveal>
        </div>
      </section>
    </>
  );
}
