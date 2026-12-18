import { WEEK_ORDER } from '@ab/shared';
import { weekdayName } from '@ab/web-kit/schedule/WeekdayTimePicker/words.helpers';
import type { DayBox, DayTogglesProps } from './DayToggles.types';

/** Saturday to Friday (docs/07 §8), the locked day ticked and fixed. */
export const dayBoxes = ({ value, locked }: Pick<DayTogglesProps, 'value' | 'locked'>): DayBox[] =>
  WEEK_ORDER.map((day) => ({
    day,
    label: weekdayName(day),
    checked: day === locked || value.includes(day),
    disabled: day === locked,
  }));

/** The picked days, the locked one counted once. */
export const pickedCount = ({ value, locked }: Pick<DayTogglesProps, 'value' | 'locked'>): number =>
  new Set([...value, ...(locked === undefined ? [] : [locked])]).size;

export const STATUS_TONE = {
  act: 'text-act font-semibold',
  quiet: 'text-ink-2',
} as const;
