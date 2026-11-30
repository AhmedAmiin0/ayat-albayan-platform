import { t, cn } from '@ab/web-kit';
import { DayTrack } from '@/features/people/teachers/availability/DayTrack';
import { RangeRow } from '@/features/people/teachers/availability/RangeRow';
import { AddRange } from './AddRange';
import type { AvailabilityDayProps } from './AvailabilityDay.types';
import { DayError } from './DayError';
import { useAvailabilityDay } from './use-availability-day';
import { cellClass, trackCellClass } from './week-classes';

/** One weekday row: ranges as selects + add/remove, the 08–24 track, its error. R-TCH-02. */
export function AvailabilityDay(props: AvailabilityDayProps) {
  const day = useAvailabilityDay(props);
  return (
    <div role="row" className={day.rowClass}>
      <div
        role="rowheader"
        className={cn(
          cellClass,
          'gap-2 pt-3 font-semibold @min-[640px]:flex-col @min-[640px]:items-start @min-[640px]:justify-center @min-[640px]:gap-0 @min-[640px]:leading-tight',
        )}
      >
        <span>{day.dayName}</span>
        {day.today && (
          <span className="text-2xs font-semibold text-ink-3">{t.availability.today}</span>
        )}
      </div>
      <div role="cell" className={cn(cellClass, 'flex-wrap gap-x-2.5 gap-y-1.5')}>
        {props.ranges.map((range, i) => (
          <span key={i} className="contents" onFocus={() => day.focus(i)} onBlur={day.leave}>
            <RangeRow
              dayName={day.dayName}
              range={range}
              invalid={day.invalidAt(i)}
              errorId={day.errorId}
              onChange={(patch) => day.change(i, patch)}
              onRemove={() => day.remove(i)}
            />
          </span>
        ))}
        <AddRange empty={props.ranges.length === 0} label={day.addLabel} onAdd={day.add} />
        <DayError id={day.errorId} text={day.problemLine} />
      </div>
      <div aria-hidden="true" className={trackCellClass}>
        <DayTrack ranges={props.ranges} now={props.now} editing={day.editing} />
      </div>
    </div>
  );
}
