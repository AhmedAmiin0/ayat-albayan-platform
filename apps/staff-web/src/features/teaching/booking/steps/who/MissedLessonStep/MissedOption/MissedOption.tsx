import { cn, teacherLabel } from '@ab/web-kit';
import { pickedText } from '@/features/teaching/booking/steps/slots/SlotStep';
import { MissedStatus } from '@/features/teaching/booking/steps/who/MissedLessonStep/MissedStatus';
import type { MissedOptionProps } from './MissedOption.types';

export function MissedOption({ candidate: c, picked, when, tz, onPick }: MissedOptionProps) {
  return (
    <li>
      <label
        className={cn(
          'flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 rounded-md border px-3 py-2.5',
          picked ? 'border-lapis bg-accent' : 'border-rule hover:bg-sunk',
        )}
      >
        <input
          type="radio"
          name="booking-missed"
          checked={picked}
          onChange={() => onPick(c)}
          className="size-4 accent-[var(--lapis)]"
        />
        <span className="min-w-0 flex-1 text-sm font-semibold">
          {pickedText(c.starts_at, tz, when)}
        </span>
        <MissedStatus status={c.status} />
        <span className="basis-full ps-7 text-xs text-ink-3">{teacherLabel(c.teacher)}</span>
      </label>
    </li>
  );
}
