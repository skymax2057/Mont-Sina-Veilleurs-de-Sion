import Link from "next/link";
import { getSessionUser } from "@/lib/auth/permissions";
import { listInbox, unreadMessageCount } from "@/lib/messages";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTimeFR } from "@/lib/utils";
import { markAllMessagesAsReadAction } from "./actions";

export const metadata = { title: "Messages" };
export const dynamic = "force-dynamic";

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ filtre?: string; envoye?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");

  const { filtre, envoye } = await searchParams;
  const showUnreadOnly = filtre === "non_lus";
  const [messages, unread] = await Promise.all([
    listInbox(user.id, showUnreadOnly ? "non_lus" : "tous"),
    unreadMessageCount(user.id),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy-900">Messages</h1>
          <p className="text-sm text-ink-secondary">
            Messagerie interne de l'équipe — {unread} non lu{unread > 1 ? "s" : ""}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild size="sm">
            <Link href="/messages/rediger">Rédiger</Link>
          </Button>
          {unread > 0 && (
            <form action={markAllMessagesAsReadAction}>
              <Button type="submit" variant="outline" size="sm">
                Tout marquer lu
              </Button>
            </form>
          )}
        </div>
      </div>

      {envoye === "1" && (
        <p className="rounded-lg bg-success/10 px-4 py-2 text-sm text-success" role="status">
          Message envoyé.
        </p>
      )}

      <div className="flex gap-2 text-sm">
        <Link
          href="/messages"
          className={`rounded-full px-3 py-1 ${!showUnreadOnly ? "bg-brand-navy-900 text-white" : "bg-surface-50 text-ink-secondary"}`}
        >
          Tous
        </Link>
        <Link
          href="/messages?filtre=non_lus"
          className={`rounded-full px-3 py-1 ${showUnreadOnly ? "bg-brand-navy-900 text-white" : "bg-surface-50 text-ink-secondary"}`}
        >
          Non lus
        </Link>
      </div>

      {messages.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-ink-secondary">
            {showUnreadOnly ? "Aucun message non lu. Belle journée !" : "Aucun message pour le moment."}
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-2">
          {messages.map((m) => (
            <li key={m.id}>
              <Link
                href={`/messages/${m.id}`}
                className={`block rounded-xl border p-4 transition hover:shadow-sm ${
                  m.readAt ? "border-slate-200 bg-white" : "border-brand-gold-500/40 bg-brand-gold-500/5"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className={`truncate text-sm ${m.readAt ? "font-medium text-ink-900" : "font-semibold text-brand-navy-900"}`}>
                    {m.subject}
                  </p>
                  {!m.readAt && <Badge variant="gold">Nouveau</Badge>}
                </div>
                <p className="mt-1 flex items-center justify-between text-xs text-ink-secondary">
                  <span>De {m.sender.displayName}</span>
                  <span>{formatDateTimeFR(m.createdAt)}</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
