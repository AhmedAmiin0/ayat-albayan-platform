import { DeliveryTicks } from '@/features/messaging/inbox/messages/components/DeliveryTicks';
import { clockText, fullTime } from '@/features/messaging/inbox/format';
import { LineBadge } from '@/features/messaging/inbox/shared/LineBadge';
import { deliveryTitle } from '@/features/messaging/inbox/messages/lib/message-notes';
import { CorrectedMark } from '@/features/messaging/inbox/messages/hide/CorrectedMark';
import type { FooterProps } from './BubbleFooter.types';

export function BubbleFooter({ m, correctedBy, clock }: FooterProps) {
  return (
    <footer className="mt-1.5 flex flex-wrap items-center justify-end gap-2 text-2xs text-ink-3">
      <LineBadge line={m.line} />
      {correctedBy && <CorrectedMark correction={correctedBy} />}
      <time dateTime={m.created_at} title={fullTime(m.created_at, clock)} className="tabular-nums">
        {/* The day separators are hidden from screen readers: they hear the full date here. */}
        <span aria-hidden="true">{clockText(m.created_at, clock)}</span>
        <span className="sr-only">{fullTime(m.created_at, clock)}</span>
      </time>
      {m.direction === 'outbound' && (
        <DeliveryTicks status={m.status} errorCode={m.error_code} times={deliveryTitle(m, clock)} />
      )}
    </footer>
  );
}
