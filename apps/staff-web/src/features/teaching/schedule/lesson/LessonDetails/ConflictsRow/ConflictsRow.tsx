import { t } from '@ab/web-kit';
import { DetailRow } from '@/features/teaching/schedule/lesson/DetailRow';
import type { ConflictsRowProps } from './ConflictsRow.types';

/** Clashes the generation job found; nothing when there are none. */
export function ConflictsRow({ lines }: ConflictsRowProps) {
  if (lines.length === 0) return null;
  return (
    <DetailRow label={t.schedule.needsReview}>
      <span className="block text-danger">{t.schedule.generatedConflict}</span>
      {lines.map((line, i) => (
        <span key={`${line}-${i}`} className="block text-xs text-ink-2">
          {line}
        </span>
      ))}
    </DetailRow>
  );
}
