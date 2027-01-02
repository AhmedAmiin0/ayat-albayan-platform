import { calendarDayText } from '@ab/time';
import { locale } from '@ab/web-kit';

const DAY = { day: 'numeric', month: 'long', year: 'numeric' } as const;

/** A calendar day in full, the same day for every reader whatever their zone. */
export const dayText = (day: string): string => calendarDayText(day, locale, DAY);
