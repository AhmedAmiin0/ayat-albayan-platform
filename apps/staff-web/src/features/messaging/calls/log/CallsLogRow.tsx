import { callEntryKind, formatCallDuration, type CallView } from '@ab/shared';
import { Link } from '@tanstack/react-router';
import { Icon, t, cn, useClock } from '@ab/web-kit';
import { listTime } from '@/features/messaging/inbox';
import { chatLink, showsPhone, useInboxMode } from '@/features/messaging/inbox';
import { callerName, callGlyph, callTone } from '@/features/messaging/calls/entries/call-text';

const ROW = 'flex min-h-14 items-center gap-3 rounded-md px-2 py-2';

/**
 * `now` is the log's one ticking clock. A call carries the family's phone, never a teacher's chat
 * ref, so a teacher's row opens nothing (docs/71 Part 2).
 */
export function CallsLogRow({ call, now }: { call: CallView; now: Date }) {
  const mode = useInboxMode();
  const kind = callEntryKind(call);
  const name = callerName(call, mode);
  const clock = useClock();
  const content = (
    <>
      <span className={cn('grid size-9 shrink-0 place-items-center rounded-full bg-sunk', callTone(kind))}>
        <Icon name={callGlyph(call)} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn('block truncate text-sm font-semibold', kind === 'missed' ? 'text-danger' : 'text-ink')}>{name}</span>
        <span className="block text-2xs text-ink-3">{t.calls.entry[kind]}</span>
      </span>
      <span className="shrink-0 text-end text-2xs text-ink-3 tabular-nums">
        <span className="block">{listTime(call.started_at, clock, now)}</span>
        {call.duration_seconds !== null && <span className="block" dir="ltr">{formatCallDuration(call.duration_seconds)}</span>}
      </span>
    </>
  );
  return (
    <li>
      {showsPhone(mode) ? (
        <Link
          {...chatLink(mode, { page: 1, calls: true, phone: call.phone_e164 })}
          className={cn(ROW, 'hover:bg-sunk')}
        >
          {content}
        </Link>
      ) : (
        <div className={ROW}>{content}</div>
      )}
    </li>
  );
}
