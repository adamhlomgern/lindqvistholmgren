import Link from "next/link";
import { CheckCircle2, MessageSquareText } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { formatRelativeSv } from "@/lib/format";
import type { CustomerMessage } from "@/lib/types";

// Visar nya chattmeddelanden som vi inte har öppnat (inte bara att kunden
// skrev senast — det ska inte tjata efter att man läst).
export function CustomerNeedsAttentionCard({
  customerId,
  latestMessage,
  unread,
}: {
  customerId: string;
  latestMessage: CustomerMessage | undefined;
  unread: boolean;
}) {
  const waitingForReply = unread && latestMessage?.authorRole === "customer";

  return (
    <Card>
      <h2 className="font-display text-sm font-semibold text-fg">Behöver hanteras</h2>

      {waitingForReply && latestMessage ? (
        <Link
          href={`/admin/kunder/${customerId}/meddelanden`}
          className="mt-3 flex items-start gap-2.5 rounded-xl bg-coral/10 px-3.5 py-3 transition-colors hover:bg-coral/15"
        >
          <MessageSquareText size={16} className="mt-0.5 shrink-0 text-coral" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-coral">Nytt meddelande från {latestMessage.authorLabel}</p>
            <p className="mt-0.5 line-clamp-1 text-sm text-fg-muted">
              {latestMessage.body || (latestMessage.attachment ? "📷 Bild" : "")}
            </p>
            <p className="mt-0.5 text-xs text-fg-subtle">{formatRelativeSv(latestMessage.createdAt)}</p>
          </div>
        </Link>
      ) : (
        <p className="mt-3 flex items-center gap-2 text-sm text-fg-muted">
          <CheckCircle2 size={16} className="text-primary" />
          Inget som kräver er uppmärksamhet just nu.
        </p>
      )}
    </Card>
  );
}
