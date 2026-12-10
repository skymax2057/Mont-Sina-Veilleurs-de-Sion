import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/shared/reveal";
import { PageHero } from "@/components/shared/page-hero";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.nav.faq,
    description:
      "Questions fréquentes sur l'Église Sion : cultes, comment venir, enfants, contact et accompagnement.",
  };
}

export default async function FaqPage() {
  const { t } = await getI18n();
  const f = t.faq;

  return (
    <>
      <PageHero
        eyebrow={f.eyebrow}
        title={
          <>
            {f.title1} <span className="text-gold-gradient">{f.title2}</span>
          </>
        }
        description={f.desc}
        listen
        crumbs={[
          { label: t.nav.accueil, href: "/" },
          { label: t.nav.faq },
        ]}
      />

      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="space-y-3">
          {f.items.map((item, i) => (
            <Reveal key={item.q} delay={i * 40}>
              <details className="group rounded-2xl border border-border bg-surface shadow-sm transition-shadow open:shadow-md">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 font-display text-base font-semibold text-ink-900 [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-navy-900/5 text-brand-navy-700 dark:text-brand-gold-300 transition-transform duration-300 group-open:rotate-45">
                    +
                  </span>
                </summary>
                <div className="px-6 pb-6 text-sm leading-relaxed text-ink-secondary">
                  {item.a}
                </div>
              </details>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-12">
          <div className="relative overflow-hidden rounded-3xl bg-navy-gradient px-8 py-12 text-center text-white grain">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              {t.contact.title1} <span className="text-gold-gradient">{t.contact.title2}</span>
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-white/70">{t.contact.desc}</p>
            <Button asChild size="lg" variant="gold" className="mt-7">
              <Link href="/contact">{t.nav.contact}</Link>
            </Button>
          </div>
        </Reveal>
      </section>
    </>
  );
}
