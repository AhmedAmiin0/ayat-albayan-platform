import { t } from '@ab/mobile-kit';

/** A summary column's spoken name; an active status column says a tap shows everything again. */
export const column = (key: 'all' | 'scheduled' | 'completed', n: number, active = false) => ({
  name: (active ? t.today.summaryFilterActive : t.today.summaryFilter)
    .replace('{n}', String(n))
    .replace('{label}', t.today.summary[key]),
});

/** A list row by its student names. */
export const row = (names: string) => ({
  name: new RegExp(`${names}.*${t.today.openLesson.split('. ')[1] ?? ''}`),
});
