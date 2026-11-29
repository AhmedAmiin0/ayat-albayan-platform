import type { ThreadView } from '@ab/shared';
import { StatusChip } from '@ab/web-kit';
import { useInboxMode } from '@/features/messaging/inbox/shared/mode';
import { windowText } from './window-state';
import { useMinuteNow } from './use-minute-now';

/** Re-renders every minute so the remaining time counts down. */
export function WindowBanner({
  thread,
  compact,
}: {
  thread: Pick<ThreadView, 'last_inbound_at'>;
  compact?: boolean;
}) {
  const mode = useInboxMode();
  const now = useMinuteNow();
  const { open, text } = windowText(thread.last_inbound_at, now, mode);
  return (
    <span data-testid="window-banner" data-open={open}>
      <StatusChip
        size="sm"
        tone={open ? 'ok' : 'act'}
        glyph={open ? 'fill' : 'hollow'}
        label={text}
        className={compact ? undefined : 'h-auto min-h-[22px] whitespace-normal py-1'}
      />
    </span>
  );
}
