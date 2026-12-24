import { useScheduleView } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import type { DayStyleToggleProps } from './DayStyleToggle.types';

const WORDS = { detailed: () => t.schedule.viewDetailed, compact: () => t.schedule.viewCompact };
const OTHER = { detailed: 'compact', compact: 'detailed' } as const;

/** The day's style: one tap switches the detailed agenda and the compact list. */
export function useDayStyleToggle({ store }: DayStyleToggleProps) {
  const style = useScheduleView(store, 'dayStyle');
  return {
    compact: style === 'compact',
    label: `${t.schedule.dayStyleLabel}: ${WORDS[style]()}`,
    flip: () => store.getState().setDayStyle(OTHER[style]),
  };
}
