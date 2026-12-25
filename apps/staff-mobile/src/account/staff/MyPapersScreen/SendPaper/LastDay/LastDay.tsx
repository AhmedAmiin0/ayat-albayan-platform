import { Button, t } from '@ab/mobile-kit';
import { DatePickerField } from '@/core/ui/form/date-picker';
import type { LastDayProps } from './LastDay.types';

/** The last day written on the paper, if any; one picked by mistake is taken off again. */
export function LastDay({ day, today, onChange, fixed }: LastDayProps) {
  return (
    <>
      <DatePickerField
        label={t.hr.phone.papers.until}
        day={day}
        range={{ min: today }}
        onChange={onChange}
        note={null}
        testID="paper-until"
      />
      {day === '' ? null : (
        <Button
          variant="ghost"
          label={t.hr.phone.papers.noUntil}
          disabled={fixed}
          onPress={() => onChange('')}
        />
      )}
    </>
  );
}
