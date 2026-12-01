import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/permissions";
import { listMessageRecipients } from "@/lib/messages";
import { MessageForm } from "./message-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Rédiger un message" };
export const dynamic = "force-dynamic";

export default async function RedigerMessagePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; sujet?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");

  const { a, sujet } = await searchParams;
  const recipients = await listMessageRecipients(user.id);
  const recipient = recipients.find((r) => r.id === a);

  return (
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Nouveau message</CardTitle>
        </CardHeader>
        <CardContent>
          <MessageForm
            recipients={recipients}
            defaultRecipientId={recipient?.id}
            defaultSubject={sujet ? `Re: ${sujet}` : ""}
          />
        </CardContent>
      </Card>
    </div>
  );
}
