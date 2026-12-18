import { DayToggles, t } from '@ab/web-kit';
import { pickedText, ruleFromSlot } from '@/features/teaching/booking';
import type { PickedSlotProps } from './PickedSlot.types';
import { repeatDays, toggleRepeat } from './repeat-days';

/** The picked time on both clocks, and for a series its repeat days (the new day always on). */
export function PickedSlot({ startsAt, scope, tz, clock, days, onDays }: PickedSlotProps) {
  if (!startsAt) return <p className="text-xs text-ink-3">{t.lessons.newTimeHint}</p>;
  return (
    <>
      <p role="status" className="rounded-md bg-sunk px-3.5 py-2.5 text-sm">
        {t.booking.picked.replace('{when}', pickedText(startsAt, tz, clock))}
      </p>
      {scope === 'rule' && (
        <DayToggles
          legend={t.booking.pickDays}
          required
          locked={ruleFromSlot(startsAt, tz).weekday}
          value={repeatDays(ruleFromSlot(startsAt, tz).weekday, days)}
          onToggle={(day) => onDays(toggleRepeat(ruleFromSlot(startsAt, tz).weekday, days, day))}
        />
      )}
    </>
  );
}
