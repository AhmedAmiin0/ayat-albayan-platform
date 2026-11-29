import { t } from '@ab/web-kit';
import { changeText } from '@/features/sales/sales/subscriptions/HistoryEntryCard/history-text';
import type { StatusChangesProps } from './StatusChanges.types';

export function StatusChanges({ changes }: StatusChangesProps) {
  return (
    <div className="grid gap-1 text-sm">
      <p className="text-xs font-semibold text-ink-3">{t.sales.history.changes}</p>
      {changes.length === 0 && <p className="text-ink-3">{t.sales.history.noChanges}</p>}
      <ul>
        {changes.map((c) => (
          <li key={c.at}>{changeText(c)}</li>
        ))}
      </ul>
    </div>
  );
}
