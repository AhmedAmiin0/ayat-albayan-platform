import { Field, Input, t, WeekdayTimePicker } from '@ab/web-kit';
import type { CourseDaysPickerProps } from './CourseDaysPicker.types';
import { useCourseDaysPicker } from './use-course-days-picker';

/**
 * The first lesson's date (from the server's today, no last day: docs/75 call 1), then the days
 * and a time for each. Hands the week plan back once every day has its time.
 */
export function CourseDaysPicker(props: CourseDaysPickerProps) {
  const { start, picker } = useCourseDaysPicker(props);
  return (
    <div className="grid gap-4">
      <Field label={t.courseDays.startDate} hint={start.hint} required>
        {(control) => (
          <Input
            {...control}
            type="date"
            dir="ltr"
            min={start.min}
            value={start.value}
            onChange={(e) => start.onChange(e.target.value)}
          />
        )}
      </Field>
      <WeekdayTimePicker {...picker} />
    </div>
  );
}
