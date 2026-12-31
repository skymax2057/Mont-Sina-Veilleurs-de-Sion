import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { getSessionUser } from "@/lib/auth/permissions";
import { listInbox, unreadMessageCount } from "@/lib/messages";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDateTimeFR, cn } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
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
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Messages"
        description={`Messagerie interne de l'équipe — ${unread} non lu${unread > 1 ? "s" : ""}.`}
        actions={
          <>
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
          </>
        }
      />

      {envoye === "1" && (
        <p className="rounded-2xl border border-success/25 bg-success/10 px-4 py-3 text-sm text-success" role="status">
          Message envoyé.
        </p>
      )}

      <div className="flex flex-wrap gap-2" aria-label="Filtrer les messages">
        <Link
          href="/messages"
          aria-current={!showUnreadOnly ? "page" : undefined}
          className={cn(
            "rounded-full px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500",
            !showUnreadOnly ? "bg-brand-navy-900 text-white" : "bg-surface text-muted-foreground hover:bg-surface-muted"
          )}
        >
          Tous
        </Link>
        <Link
          href="/messages?filtre=non_lus"
          aria-current={showUnreadOnly ? "page" : undefined}
          className={cn(
            "rounded-full px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500",
            showUnreadOnly ? "bg-brand-navy-900 text-white" : "bg-surface text-muted-foreground hover:bg-surface-muted"
          )}
        >
          Non lus
        </Link>
      </div>

      {messages.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-5 w-5" aria-hidden />}
          title={showUnreadOnly ? "Aucun message non lu" : "Aucun message"}
          description={showUnreadOnly ? "Belle journée !" : "Aucun message pour le moment."}
        />
      ) : (
        <ul className="space-y-3">
          {messages.map((message) => (
            <li key={message.id}>
              <Link
                href={`/messages/${message.id}`}
                className={cn(
                  "block rounded-[1.5rem] border p-4 transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500",
                  message.readAt
                    ? "border-border bg-surface"
                    : "border-brand-gold-500/50 bg-brand-gold-100/40 dark:bg-brand-gold-500/15"
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className={cn("min-w-0 truncate text-sm", message.readAt ? "font-medium text-foreground" : "font-semibold text-ink-900")}>
                    {message.subject}
                  </p>
                  {!message.readAt && <Badge variant="gold">Nouveau</Badge>}
                </div>
                <p className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>De {message.sender.displayName}</span>
                  <span>{formatDateTimeFR(message.createdAt)}</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
