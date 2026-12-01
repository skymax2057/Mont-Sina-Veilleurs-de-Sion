import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ContactForm } from "./contact-form";
import { formatDateTimeFR } from "@/lib/utils";
import type { Content, Event } from "@prisma/client";

export const dynamic = "force-dynamic";

const PROMISE = ["Accueillir.", "Informer.", "Relier.", "Accompagner."];

async function getUpcomingEvents(): Promise<(Content & { event: Event | null })[]> {
  try {
    return await prisma.content.findMany({
      where: {
        type: "EVENEMENT",
        status: "PUBLIE",
        event: { startsAt: { gte: new Date() } },
      },
      include: { event: true },
      orderBy: { event: { startsAt: "asc" } },
      take: 3,
    });
  } catch {
    // Base indisponible (ex. avant `prisma db push`) : page publique dégradée proprement.
    return [];
  }
}

export default async function HomePage() {
  const events = await getUpcomingEvents();

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-brand-navy-900 text-white">
        <Image
          src="/images/hero-accueil.jpg"
          alt=""
          fill
          priority
          className="object-cover opacity-25"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-navy-900/70 via-brand-navy-900/80 to-brand-navy-900" />
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <p className="text-sm font-medium uppercase tracking-widest text-brand-gold-300">
            Église Mont-Sinaï · C.I.M.P
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
            {PROMISE.map((word) => (
              <span key={word} className="mr-3 text-brand-gold-300">
                {word}
              </span>
            ))}
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80">
            Bienvenue sur Veilleurs de Sion, le portail de notre communauté.
            Retrouvez nos rendez-vous, nos annonces et un moyen simple de nous
            contacter — avec le respect et la confidentialité que chacun mérite.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Button asChild size="lg">
              <Link href="#contact">Être recontacté</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <Link href="#evenements">Voir les événements</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section id="mission" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold text-brand-navy-900">Notre mission</h2>
            <p className="mt-4 leading-relaxed text-ink-900">
              Le Centre d'Impact Mondial Prophétique — Église Mont-Sinaï est une
              communauté qui accueille chacune et chacun tel qu'il est. Notre
              équipe vous accompagne dans votre parcours spirituel et humain,
              avec écoute, discrétion et bienveillance.
            </p>
            <p className="mt-4 leading-relaxed text-ink-secondary">
              Ce site est votre point d'entrée : horaires, événements, annonces
              et un formulaire de contact traité avec le plus grand soin.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ["Accueil", "Vous êtes nouveau ? Nous serons heureux de faire votre connaissance."],
              ["Annonces", "Toute l'actualité de la communauté en un coup d'œil."],
              ["Événements", "Cultes, réunions et rendez-vous à ne pas manquer."],
              ["Accompagnement", "Un échange confidentiel si vous souhaitez être guidé."],
            ].map(([title, text]) => (
              <Card key={title} className="border-0 bg-white shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base text-brand-navy-900">{title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm leading-relaxed text-ink-secondary">
                  {text}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Événements */}
      <section id="evenements" className="scroll-mt-20 bg-surface-50 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-brand-navy-900">Prochains événements</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {events.length === 0 ? (
              <Card className="md:col-span-3 border-dashed">
                <CardContent className="py-10 text-center text-ink-secondary">
                  Aucun événement à venir pour le moment — revenez bientôt !
                </CardContent>
              </Card>
            ) : (
              events.map((item) => (
                <Card key={item.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="gold">Événement</Badge>
                      <span className="text-xs text-ink-secondary">
                        {item.event?.startsAt ? formatDateTimeFR(item.event.startsAt) : "—"}
                      </span>
                    </div>
                    <CardTitle className="mt-2 text-lg">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm text-ink-secondary">
                    {item.event?.locationName && <p>📍 {item.event.locationName}</p>}
                    {item.summary && <p>{item.summary}</p>}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Annonces */}
      <section id="annonces" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-bold text-brand-navy-900">Annonces</h2>
        <p className="mt-3 max-w-2xl text-ink-secondary">
          Les annonces de la communauté seront bientôt publiées ici. En
          attendant, vous pouvez nous contacter pour toute question.
        </p>
        <Button asChild variant="outline" className="mt-6">
          <Link href="#contact">Poser une question</Link>
        </Button>
      </section>

      {/* Contact */}
      <section id="contact" className="scroll-mt-20 bg-surface-50 py-16">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold text-brand-navy-900">
              Nous vous recontacterons
            </h2>
            <p className="mt-4 leading-relaxed text-ink-900">
              Que vous souhaitiez faire la connaissance de la communauté,
              poser une question ou demander un accompagnement, laissez-nous
              vos coordonnées. Un membre de notre équipe d'accueil vous
              répondra avec attention.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-ink-secondary">
              <li>✓ Vos données restent confidentielles.</li>
              <li>✓ Vous choisissez vos préférences de contact.</li>
              <li>✓ Vous pouvez retirer votre accord à tout moment.</li>
            </ul>
          </div>
          <ContactForm />
        </div>
      </section>
    </>
  );
}
