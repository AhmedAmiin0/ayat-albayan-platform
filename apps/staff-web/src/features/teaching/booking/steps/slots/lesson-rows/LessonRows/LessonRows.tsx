import { Button, FormAlert, t } from '@ab/web-kit';
import { LessonRow as RowView } from '@/features/teaching/booking/steps/slots/lesson-rows/LessonRow';
import type { LessonRowsProps } from './LessonRows.types';
import { useLessonRows } from './use-lesson-rows';

/**
 * A package's lesson days: per day a date and a time in the family's zone. A course has a row
 * per day a week and keeps one at least; the admin adds and removes days. Each time is read
 * against the slot grid's data (free, busy, outside the availability, past) with the nearest
 * free times to take; the series check below decides (SeriesCheck).
 */
export function LessonRows(props: LessonRowsProps) {
  const { intro, failed, rows, ctx, errorAt, handlersAt, canAdd, add } = useLessonRows(props);
  return (
    <div className="grid gap-3">
      <p className="text-xs text-ink-2">{intro}</p>
      {failed && <FormAlert>{t.booking.slotsError}</FormAlert>}
      {rows.map((row, i) => (
        <RowView key={i} at={{ index: i, row, error: errorAt(i) }} ctx={ctx} on={handlersAt(i)} />
      ))}
      {canAdd && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="justify-self-start"
          onClick={add}
        >
          {t.lessonTimes.addDay}
        </Button>
      )}
    </div>
  );
}
