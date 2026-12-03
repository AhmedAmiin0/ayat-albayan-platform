import { subscriptionStatusStyle } from '@ab/money';
import { Ltr, StatusChip, t } from '@ab/web-kit';
import { DetailRow } from '@/features/teaching/schedule/lesson/DetailRow';
import type { StudentsRowProps } from './StudentsRow.types';

export function StudentsRow({ students }: StudentsRowProps) {
  return (
    <DetailRow label={t.schedule.students}>
      {students.map((s) => (
        <span key={s.id} className="me-3 inline-flex items-baseline gap-1.5">
          {s.name}
          <Ltr className="text-xs text-ink-3">{s.code}</Ltr>
          {s.unpaid && (
            <StatusChip
              {...subscriptionStatusStyle.unpaid}
              label={t.subscriptions.unpaidFlag}
              size="sm"
            />
          )}
        </span>
      ))}
    </DetailRow>
  );
}
