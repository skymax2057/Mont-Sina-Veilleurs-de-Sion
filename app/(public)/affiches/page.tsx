import Image from "next/image";
import { getPublishedContents } from "@/lib/content";
import { ContentCard } from "@/components/shared/content-card";

export const metadata = { title: "Affiches" };
export const dynamic = "force-dynamic";

export default async function AffichesPage() {
  const affiches = await getPublishedContents({ type: "POSTER", take: 50 });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-brand-navy-900">Affiches</h1>
      <p className="mt-2 max-w-2xl text-ink-secondary">
        Les affiches et visuels des temps forts de la communauté.
      </p>

      {affiches.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Image
            src="/images/priere-espoir.jpg"
            alt=""
            width={160}
            height={100}
            className="rounded-lg object-cover opacity-70"
          />
          <p className="mt-4 text-ink-secondary">
            Les prochaines affiches seront publiées ici très prochainement.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {affiches.map((a) => (
            <ContentCard
              key={a.id}
              type={a.type}
              title={a.title}
              slug={a.slug}
              summary={a.summary}
              basePath="/affiches"
              imageUrl={a.coverMedia ? `/${a.coverMedia.storageKey}` : null}
              imageAlt={a.coverMedia?.altText}
            />
          ))}
        </div>
      )}
    </div>
  );
}
