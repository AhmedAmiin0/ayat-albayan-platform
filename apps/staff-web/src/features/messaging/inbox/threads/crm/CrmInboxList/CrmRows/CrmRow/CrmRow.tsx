import { Link } from '@tanstack/react-router';
import { cn, lazyRow } from '@ab/web-kit';
import type { CrmRowProps } from './CrmRow.types';
import { CHIP, STATUS_TONE } from '@/features/messaging/inbox/threads/crm/crm-words';
import { useCrmRow } from './use-crm-row';

/** One gated chat: name and time, then its channel, status, owner and my unread count. */
export function CrmRow(props: CrmRowProps) {
  const v = useCrmRow(props);
  return (
    <li className={lazyRow}>
      <Link
        {...v.link}
        onClick={v.open}
        aria-label={v.label}
        aria-current={v.active ? 'page' : undefined}
        className="grid gap-1 border-b border-rule px-2.5 py-3 text-ink no-underline hover:bg-sunk aria-[current=page]:bg-lapis-wash"
      >
        <span className="flex min-w-0 items-baseline justify-between gap-2">
          <span dir={v.nameDir} className="min-w-0 truncate font-semibold">
            {v.name}
          </span>
          <span className="text-2xs text-ink-3 tabular-nums">{v.time}</span>
        </span>
        <span className="flex flex-wrap items-center gap-1.5">
          <span className={cn(CHIP, 'bg-lapis-wash text-lapis')}>{v.channel}</span>
          <span className={cn(CHIP, STATUS_TONE[props.row.status])}>{v.status}</span>
          {v.owner && <span className="text-2xs text-ink-2">{v.owner}</span>}
          {v.unread > 0 && (
            <span className="ms-auto rounded-full bg-act px-1.5 text-2xs font-bold text-card tabular-nums">
              {v.unread}
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}
