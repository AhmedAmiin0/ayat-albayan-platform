import { counted } from '@ab/core';
import { RequiredMark } from '@ab/web-kit/components/ui/form/Label';
import { Checkbox } from '@ab/web-kit/components/ui/toggle/Checkbox';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import type { DayTogglesProps } from './DayToggles.types';
import { dayBoxes, pickedCount, STATUS_TONE } from './day-toggles.helpers';

/**
 * The lesson days as one checkbox group. A refused tap never unticks or swaps a day: the caller
 * keeps `value` and says why in `status`, which sits in a live region mounted from the start.
 */
export function DayToggles(props: DayTogglesProps) {
  const { legend, value, onToggle, locked, required, hint, status } = props;
  const boxes = dayBoxes({ value, locked });
  const count = counted(t.booking.perWeek, pickedCount({ value, locked }));
  const tone = STATUS_TONE[status?.tone ?? 'quiet'];
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 text-sm font-semibold">
        {legend}
        {required && <RequiredMark />}
        <span className="ms-2 text-xs font-normal text-ink-3 tabular-nums">{count}</span>
      </legend>
      {hint && <p className="text-xs text-ink-2">{hint}</p>}
      <div className="grid grid-cols-2 gap-x-4 min-[420px]:grid-cols-4">
        {boxes.map((box) => (
          <Checkbox
            key={box.day}
            label={box.label}
            checked={box.checked}
            disabled={box.disabled}
            onCheckedChange={() => onToggle(box.day)}
          />
        ))}
      </div>
      <p role="status" className={cn('min-h-5 text-xs', tone)}>
        {status?.text}
      </p>
    </fieldset>
  );
}
