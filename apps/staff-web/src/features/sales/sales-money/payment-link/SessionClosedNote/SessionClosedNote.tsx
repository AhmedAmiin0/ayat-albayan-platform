import { t } from '@ab/web-kit';
import type { LinkChat } from '@/features/sales/sales-money/payment-link/SendInChat';

/** A closed chat session cannot take a text: the same rule as the box itself. */
export function SessionClosedNote({ chat }: { chat: LinkChat | null }) {
  if (!chat || chat.canSend) return null;
  return (
    <p className="rounded-md bg-gold-wash px-3 py-2 text-xs text-ink">{t.inbox.sessionClosed}</p>
  );
}
