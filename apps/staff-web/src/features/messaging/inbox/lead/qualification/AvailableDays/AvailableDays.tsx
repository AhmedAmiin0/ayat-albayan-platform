import { t } from '@ab/web-kit';
import { WEEK_ORDER } from '@ab/shared';
import type { AvailableDaysProps } from './AvailableDays.types';

export function AvailableDays({ days, onToggle }: AvailableDaysProps) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{t.leads.availableDays}</legend>
      <div className="flex flex-wrap gap-x-3.5 gap-y-1">
        {WEEK_ORDER.map((day) => (
          <label key={day} className="flex min-h-11 items-center gap-2 text-sm sm:min-h-8">
            <input
              type="checkbox"
              checked={days.includes(day)}
              onChange={() => onToggle(day)}
              className="size-4 accent-[var(--lapis)]"
            />
            <span>{t.enums.weekday[day]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
