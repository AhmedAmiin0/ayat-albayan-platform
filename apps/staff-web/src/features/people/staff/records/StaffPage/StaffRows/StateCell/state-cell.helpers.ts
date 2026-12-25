import { calendarDayText } from '@ab/time';
import { locale, t } from '@ab/web-kit';

const DAY = { day: 'numeric', month: 'long', year: 'numeric' } as const;
export const lastDay = (day: string): string =>
  t.hr.list.left.replace('{day}', calendarDayText(day, locale, DAY));
