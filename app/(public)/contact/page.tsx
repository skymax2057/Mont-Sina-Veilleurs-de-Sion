import type { Metadata } from "next";
import Image from "next/image";
import { Reveal } from "@/components/shared/reveal";
import { ContactForm } from "../contact-form";
import { Card, CardContent } from "@/components/ui/card";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.nav.contact,
    description:
      "Contactez l'équipe de l'Église Mont-Sinaï : horaires des cultes, localisation, accompagnement pastoral et formulaire de demande de recontact.",
  };
}

export default async function ContactPage() {
  const { t } = await getI18n();

  return (
    <>
      <section className="bg-navy-gradient grain relative overflow-hidden py-20 text-center text-white">
        <div className="mx-auto max-w-3xl px-4">
          <p className="eyebrow justify-center text-brand-gold-300">{t.contact.eyebrow}</p>
          <h1 className="mt-5 font-display text-4xl font-semibold sm:text-5xl">
            {t.contact.title1} <span className="text-gold-gradient">{t.contact.title2}</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-white/70">{t.contact.desc}</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
          <Reveal className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
              {t.contact.infos.map((info) => (
                <Card key={info.titre} className="card-premium border-0 bg-white shadow-sm">
                  <CardContent className="p-5">
                    <h2 className="font-display text-base font-semibold text-brand-navy-900">
                      {info.titre}
                    </h2>
                    <ul className="mt-2 space-y-1 text-sm text-ink-secondary">
                      {info.lignes.map((l) => (
                        <li key={l}>{l}</li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-surface-100">
              <Image
                src="/images/annonce-lumiere.jpg"
                alt={t.contact.imgAlt}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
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
