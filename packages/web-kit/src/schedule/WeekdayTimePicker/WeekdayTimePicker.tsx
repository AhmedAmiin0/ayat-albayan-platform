import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { DayTimeRow } from './DayTimeRow';
import { DayToggles } from './DayToggles';
import { LessonDates } from './LessonDates';
import type { WeekdayTimePickerProps } from './WeekdayTimePicker.types';
import { useWeekdayTimePicker } from './use-weekday-time-picker';

/**
 * A weekly course's days, each with its own time in the course zone (docs/75). Every time says
 * whether all the course's weeks can have it, read from GET …/weekly-slots by the screen.
 */
export function WeekdayTimePicker(props: WeekdayTimePickerProps) {
  const v = useWeekdayTimePicker(props);
  return (
    <div className="grid gap-4">
      <DayToggles
        legend={t.booking.pickDays}
        value={v.weekdays}
        onToggle={v.toggle}
        required
        hint={v.hint}
        status={v.status}
      />
      {v.loading && <p className="text-xs text-ink-3">{t.common.loading}</p>}
      {v.failed && (
        <FormAlert>
          {t.booking.slotsError}{' '}
          <Button type="button" variant="secondary" size="sm" onClick={v.retry}>
            {t.common.retry}
          </Button>
        </FormAlert>
      )}
      {v.rows.map((row) => (
        <DayTimeRow key={row.key} {...row.props} />
      ))}
      <LessonDates {...v.lessons} />
      {v.missing && <p className="text-xs font-semibold text-act">{v.missing}</p>}
    </div>
  );
}
