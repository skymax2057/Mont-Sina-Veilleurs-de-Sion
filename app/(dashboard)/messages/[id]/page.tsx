import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/permissions";
import { getMessageForUser } from "@/lib/messages";
import { markMessageAsReadAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTimeFR } from "@/lib/utils";

export const metadata = { title: "Message" };
export const dynamic = "force-dynamic";

export default async function MessageDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");
  const { id } = await params;

  const message = await getMessageForUser(id, user.id);
  if (!message) notFound();

  const isRecipient = message.recipientId === user.id;
  const other = isRecipient ? message.sender : message.recipient;

  if (isRecipient && !message.readAt) {
    await markMessageAsReadAction(message.id);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/messages" className="text-sm text-brand-navy-700 dark:text-brand-gold-300 hover:underline">
        ← Messages
      </Link>

      <Card>
        <CardHeader className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-lg font-bold text-ink-900">{message.subject}</h1>
            {isRecipient && <Badge variant={message.readAt ? "outline" : "gold"}>
              {message.readAt ? "Lu" : "Nouveau"}
            </Badge>}
          </div>
          <p className="text-xs text-ink-secondary">
            {isRecipient ? "De" : "À"} {other.displayName} · {formatDateTimeFR(message.createdAt)}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="whitespace-pre-line leading-relaxed text-ink-900">{message.body}</p>
          <div className="border-t border-border pt-4">
            <Button asChild variant="outline" size="sm">
              <Link href={`/messages/rediger?a=${other.id}&sujet=${encodeURIComponent(message.subject.replace(/^Re:\s*/i, ""))}`}>
                Répondre
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
