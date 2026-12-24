import { cardTag } from '@ab/client-core';
import { cn, NuqtaGlyph, Pill, t, teacherLabel } from '@ab/web-kit';
import type { TeacherOptionProps } from './TeacherOption.types';
import { teacherFacts, teacherLoad } from './teacher-option.helpers';

/** One radio card: name, facts, load, and why the teacher can't be picked. */
export function TeacherOption({ option, checked, onPick }: TeacherOptionProps) {
  const unavailable = !option.has_availability;
  const tag = cardTag(option);

  return (
    <label
      className={cn(
        'ab-lift flex min-h-11 cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5',
        checked ? 'border-lapis bg-accent' : 'border-rule hover:bg-sunk',
        unavailable && 'cursor-not-allowed bg-sunk/60 hover:bg-sunk/60',
      )}
    >
      <input
        type="radio"
        name="booking-teacher"
        checked={checked}
        disabled={unavailable}
        onChange={onPick}
        className="mt-1.5 size-4 accent-[var(--lapis)]"
      />
      <span className="grid min-w-0 gap-0.5">
        <span className="flex flex-wrap items-center gap-2">
          <span className={cn('font-semibold', unavailable && 'text-ink-3')}>
            {teacherLabel(option)}
          </span>
          {tag && <Pill tone="neutral">{t.genderRule[tag]}</Pill>}
        </span>
        <span className="text-xs text-ink-3">{teacherFacts(option)}</span>
        <span className="text-xs text-ink-2 tabular-nums">{teacherLoad(option)}</span>
        {option.current_man && (
          <span className="text-xs text-ink-2">{t.genderRule.hersNote}</span>
        )}
        {unavailable && (
          <span className="flex items-center gap-1.5 text-xs text-ink-2">
            <NuqtaGlyph shape="struck" />
            <span>{`${t.booking.notAvailable}: ${t.booking.noAvailabilityWhy}`}</span>
          </span>
        )}
      </span>
    </label>
  );
}
