import { t } from '@ab/web-kit';
import { EditTimeConfirm } from '@/features/teaching/schedule/edit-time/EditTimeConfirm';
import type { TimeSummaryProps } from './TimeSummary.types';

/** Before and after once something changed, else a line that nothing has yet. */
export function TimeSummary({ changed, valid, ...confirm }: TimeSummaryProps) {
  if (!valid) return null;
  return changed ? (
    <EditTimeConfirm {...confirm} />
  ) : (
    <p className="text-xs text-ink-3">{t.lessons.timeEdit.unchanged}</p>
  );
}
