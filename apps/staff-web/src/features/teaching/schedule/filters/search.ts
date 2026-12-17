import { GENDERS, lessonStatusSchema, PROGRAMS } from '@ab/catalog';
import { scheduleStatusSchema } from '@ab/schedule';
import { weekStart } from '@ab/time';
import { z } from 'zod';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isRealDay = (date: string) => !Number.isNaN(Date.parse(date));
const date = z.string().regex(DATE).refine(isRealDay);

/** The router JSON-encodes arrays; a typed URL may say `teachers=a,b`. Blank ids are dropped. */
const teacherIds = z
  .union([z.array(z.string().catch('')), z.string().transform((list) => list.split(','))])
  .transform((list) => [...new Set(list.map((x) => x.trim()).filter((x) => x !== ''))])
  .refine((list) => list.length > 0)
  .optional()
  .catch(undefined);

/** `Object.entries` types optional keys without `undefined`, yet a dropped value is undefined. */
const isSet = (entry: readonly [string, unknown]) => entry[1] !== undefined;

const closed = z.union([z.literal(true), z.literal('true')]).transform((): true => true);

/** /admin/schedule URL state; defaults (this week, everyone, open lessons) stay out of the URL. */
const searchSchema = z.object({
  /** One day instead of the week grid: the day board or the compact day. */
  view: z.enum(['day', 'compact']).optional().catch(undefined),
  /** The day of a day view, "YYYY-MM-DD"; none = today. */
  day: date.optional().catch(undefined),
  /** Saturday of the week shown. */
  week: date
    .transform((d) => weekStart(d))
    .optional()
    .catch(undefined),
  /** Picked teachers; none = everyone. */
  teachers: teacherIds,
  gender: z.enum(GENDERS).optional().catch(undefined),
  program: z.enum(PROGRAMS).optional().catch(undefined),
  status: lessonStatusSchema.optional().catch(undefined),
  closed: closed.optional().catch(undefined),
  /** The compact day's status tab; none = all. */
  tab: scheduleStatusSchema.exclude(['all']).optional().catch(undefined),
});
export type ScheduleSearch = z.infer<typeof searchSchema>;

/**
 * Route `validateSearch`: bad values are dropped, any week date snaps to its Saturday. The old
 * `?teacher=<id>` (journeys 1 and 4) reads as one picked teacher.
 */
export function parseScheduleSearch(raw: Record<string, unknown>): ScheduleSearch {
  const s = searchSchema.parse(raw);
  const dayView = s.view !== undefined;
  const search: ScheduleSearch = {
    ...s,
    teachers: s.teachers ?? teacherIds.parse(raw.teacher),
    day: dayView ? s.day : undefined,
    week: dayView ? undefined : s.week,
    tab: s.view === 'compact' ? s.tab : undefined,
  };
  return Object.fromEntries(Object.entries(search).filter(isSet));
}
