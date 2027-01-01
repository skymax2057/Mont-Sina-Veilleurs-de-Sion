import { Download, MailOpen } from "lucide-react";
import { requirePermission } from "@/lib/auth/permissions";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS } from "@/lib/permissions";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/page-header";
import { TableCard } from "@/components/dashboard/table-card";
import { EmailTestButton } from "@/components/dashboard/email-test-button";
import { formatDateFR } from "@/lib/utils";

export const metadata = { title: "Newsletter" };
export const dynamic = "force-dynamic";

const SOURCE_LABELS: Record<string, string> = {
  footer: "Footer du site",
};

export default async function NewsletterAdminPage() {
  await requirePermission(PERMISSIONS.USERS_MANAGE);

  const subscribers = await prisma.newsletterSubscriber.findMany({
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  const total = await prisma.newsletterSubscriber.count();
  const thisMonth = await prisma.newsletterSubscriber.count({
    where: { createdAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) } },
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Newsletter"
        description="Abonnés au formulaire du footer du site public."
        actions={
          <Button asChild variant="outline">
            <a href="/api/admin/newsletter" download>
              <Download className="size-4" aria-hidden />
              Exporter CSV
            </a>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-gold-100 text-brand-navy-700 dark:bg-brand-gold-500/10 dark:text-brand-gold-300">
              <MailOpen className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">Abonnés</p>
              <p className="font-display text-3xl font-semibold text-foreground">{total}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Inscriptions ce mois</p>
            <p className="mt-1 font-display text-3xl font-semibold text-foreground">{thisMonth}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Source</p>
            <p className="mt-1 text-sm font-medium text-foreground">Formulaire footer</p>
          </CardContent>
        </Card>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink-900">
          Derniers abonnés {subscribers.length < total ? <span className="text-sm font-normal text-ink-secondary">(500 plus récents sur {total})</span> : null}
        </h2>
        {subscribers.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-ink-secondary">
              Aucun abonné pour le moment — le formulaire est dans le footer du site.
            </CardContent>
          </Card>
        ) : (
          <TableCard>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-ink-secondary">
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Langue</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Inscrit le</th>
                </tr>
              </thead>
              <tbody>
                {subscribers.map((s) => (
                  <tr key={s.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 font-medium text-ink-900">{s.email}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">{s.lang.toUpperCase()}</Badge>
                    </td>
                    <td className="px-4 py-3 text-ink-secondary">
                      {SOURCE_LABELS[s.source] ?? s.source}
                    </td>
                    <td className="px-4 py-3 text-ink-secondary">{formatDateFR(s.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
        )}
        <p className="text-xs text-ink-secondary">
          Besoin d&apos;une liste pour un envoi ? Exportez le CSV — la désinscription se fera
          manuellement pour l&apos;instant (demandez la suppression d&apos;un email si besoin).
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-ink-900">Emails transactionnels</h2>
        <Card>
          <CardContent className="space-y-3 p-5">
            <p className="text-sm text-ink-secondary">
              Les codes de connexion MFA et les notifications passent par le serveur SMTP
              configuré. Si des utilisateurs signalent ne pas recevoir leurs codes, lancez
              ce test : l&apos;erreur exacte sera affichée ci-dessous.
            </p>
            <EmailTestButton />
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
