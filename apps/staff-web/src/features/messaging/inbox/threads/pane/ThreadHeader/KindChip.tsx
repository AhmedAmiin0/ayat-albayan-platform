import type { ThreadView } from '@ab/shared';
import { StatusChip, t } from '@ab/web-kit';
import { threadKind } from '@/features/messaging/inbox/format';
import { leadChip } from '@/features/messaging/inbox/sales/subscription';

/** A lead shows its status chip; anyone else their kind, or an unknown number. */
export function KindChip({ thread: th }: { thread: ThreadView }) {
  const kind = threadKind(th);
  if (kind === 'lead' && th.lead_status)
    return <StatusChip size="sm" {...leadChip(th.lead_status)} />;
  return (
    <span className="font-semibold text-ink-2">
      {kind ? t.inbox.kind[kind] : t.inbox.unknownNumber}
    </span>
  );
}
