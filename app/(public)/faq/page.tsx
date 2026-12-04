import type { Metadata } from "next";
import { Reveal } from "@/components/shared/reveal";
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
      <section className="bg-navy-gradient grain relative overflow-hidden py-20 text-center text-white">
        <div className="mx-auto max-w-3xl px-4">
          <p className="eyebrow justify-center text-brand-gold-300">{f.eyebrow}</p>
          <h1 className="mt-5 font-display text-4xl font-semibold sm:text-5xl">
            {f.title1} <span className="text-gold-gradient">{f.title2}</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-white/70">{f.desc}</p>
        </div>
      </section>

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
      </section>
    </>
  );
}
