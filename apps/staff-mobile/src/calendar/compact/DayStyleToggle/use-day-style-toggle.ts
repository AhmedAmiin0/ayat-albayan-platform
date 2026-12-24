import { useScheduleView } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import type { DayStyleToggleProps } from './DayStyleToggle.types';

const WORDS = { detailed: () => t.schedule.viewDetailed, compact: () => t.schedule.viewCompact };
const OTHER = { detailed: 'compact', compact: 'detailed' } as const;
/** Three short lines: the compact list. */
const COMPACT_GLYPH = 'M4 6h16M4 12h16M4 18h16';

/** The day's style: one tap switches the detailed agenda and the compact list. */
export function useDayStyleToggle({ store }: DayStyleToggleProps) {
  const style = useScheduleView(store, 'dayStyle');
  return {
    compact: style === 'compact',
    glyph: COMPACT_GLYPH,
    label: `${t.schedule.dayStyleLabel}: ${WORDS[style]()}`,
    flip: () => store.getState().setDayStyle(OTHER[style]),
  };
}
