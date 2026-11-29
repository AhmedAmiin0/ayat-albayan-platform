import { Ltr, t, cn } from '@ab/web-kit';
import { formatDate } from '@/features/sales/leads';
import { EntryPayments } from './EntryPayments';
import type { HistoryEntryCardProps } from './HistoryEntryCard.types';
import { fill, status } from './history-text';
import { StatusChanges } from './StatusChanges';

export function HistoryEntryCard({ entry, current, action }: HistoryEntryCardProps) {
  const h = t.sales.history;
  return (
    <li
      className={cn(
        'grid gap-2 rounded-md border border-rule bg-page p-4',
        current && 'border-lapis',
      )}
    >
      <p className="flex flex-wrap items-baseline gap-x-3 font-semibold">
        <span>{entry.package ?? '—'}</span>
        <span className="text-ink-2">{status(entry.status)}</span>
        {current && <span className="text-xs text-lapis">{h.current}</span>}
      </p>
      <p className="flex flex-wrap gap-x-4 text-sm text-ink-2">
        <span>
          {fill(h.starts, { date: '' })}
          <Ltr className="tabular-nums">{entry.starts_on}</Ltr>
        </span>
        {entry.renews_on && (
          <span>
            {fill(h.renews, { date: '' })}
            <Ltr className="tabular-nums">{entry.renews_on}</Ltr>
          </span>
        )}
        {entry.ended_at && <span>{fill(h.ended, { date: formatDate(entry.ended_at) })}</span>}
      </p>
      {action}
      <p className="text-sm tabular-nums">
        {fill(h.used, { used: String(entry.lessons_used), total: String(entry.lessons_total) })} ·{' '}
        {fill(h.remaining, { n: String(entry.lessons_remaining) })}
      </p>
      <StatusChanges changes={entry.status_changes} />
      <EntryPayments payments={entry.payments} />
    </li>
  );
}
