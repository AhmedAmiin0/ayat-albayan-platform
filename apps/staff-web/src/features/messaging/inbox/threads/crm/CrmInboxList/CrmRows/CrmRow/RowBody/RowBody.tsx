import { cn } from '@ab/web-kit';
import { CHIP, STATUS_TONE } from '@/features/messaging/inbox/threads/crm/crm-words';
import type { RowBodyProps } from './RowBody.types';

/** Name and time, the last message, then the channel, status, owner and my unread count. */
export function RowBody(props: RowBodyProps) {
  return (
    <>
      <span className="flex min-w-0 items-baseline justify-between gap-2">
        <span dir={props.nameDir} className="min-w-0 truncate font-semibold">
          {props.name}
        </span>
        <span className="text-2xs text-ink-3 tabular-nums">{props.time}</span>
      </span>
      {props.row.last_preview && (
        <span data-testid="crm-row-preview" dir="auto" className="truncate text-xs text-ink-2">
          {props.row.last_preview}
        </span>
      )}
      <span className="flex flex-wrap items-center gap-1.5">
        <span className={cn(CHIP, 'bg-lapis-wash text-lapis')}>{props.channel}</span>
        <span className={cn(CHIP, STATUS_TONE[props.row.status])}>{props.status}</span>
        {props.owner && <span className="text-2xs text-ink-2">{props.owner}</span>}
        {props.row.my_unread > 0 && (
          <span className="ms-auto rounded-full bg-act px-1.5 text-2xs font-bold text-card tabular-nums">
            {props.row.my_unread}
          </span>
        )}
      </span>
    </>
  );
}
