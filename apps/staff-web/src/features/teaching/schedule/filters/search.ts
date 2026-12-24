import { GENDERS, lessonStatusSchema, PROGRAMS } from '@ab/catalog';
import { weekStyleSchema } from '@ab/client-core';
import { schedulePeriodSchema, scheduleStatusSchema, type SchedulePeriod } from '@ab/schedule';
import { weekStart } from '@ab/time';
import { z } from 'zod';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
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

/**
 * /admin/schedule URL state (R-SCH-01). Defaults (today, this week, this month, everyone, open
 * lessons) stay out of the URL. Each period has its own anchor, as the URLs before the switch:
 * - `view=day|compact` and `day=YYYY-MM-DD`: one day, the detailed board or the compact list;
 * - `week=YYYY-MM-DD` (snapped to its Saturday) and `layout=calendar|table`;
 * - `month=YYYY-MM`.
 * `day` stays beside the week or month anchor: the picked day, opened again on a switch back.
 * `period=day|week|month` names the period outright. With neither a period nor an anchor the
 * browser's last choice decides, and so do the day's style and the week's layout when absent.
 */
const searchSchema = z.object({
  period: schedulePeriodSchema.optional().catch(undefined),
  view: z.enum(['day', 'compact']).optional().catch(undefined),
  day: date.optional().catch(undefined),
  week: date
    .transform((d) => weekStart(d))
    .optional()
    .catch(undefined),
  month: z.string().regex(MONTH).optional().catch(undefined),
  layout: weekStyleSchema.optional().catch(undefined),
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

const ANCHORS: readonly [keyof ScheduleSearch, SchedulePeriod][] = [
  ['view', 'day'],
  ['week', 'week'],
  ['month', 'month'],
];

/** The period the URL itself names, by `period` or by an anchor; undefined = the device's. */
export function urlPeriod(s: ScheduleSearch): SchedulePeriod | undefined {
  return s.period ?? ANCHORS.find(([key]) => s[key] !== undefined)?.[1];
}

/** Without `view` the day style is the saved one, which may be compact. */
const keepsTab = (view: ScheduleSearch['view'], period: SchedulePeriod | undefined) =>
  view !== 'day' && (period === 'day' || period === undefined);

const only = <T>(keep: boolean, value: T): T | undefined => (keep ? value : undefined);

/**
 * Route `validateSearch`: bad values are dropped, any week date snaps to its Saturday, an anchor
 * of another period is dropped, and so is a picked day when no period is named. The old
 * `?teacher=<id>` (journeys 1 and 4) reads as one picked teacher.
 */
export function parseScheduleSearch(raw: Record<string, unknown>): ScheduleSearch {
  const s = searchSchema.parse(raw);
  const period = urlPeriod(s);
  const search: ScheduleSearch = {
    ...s,
    teachers: s.teachers ?? teacherIds.parse(raw.teacher),
    view: only(period === 'day', s.view),
    day: only(period !== undefined, s.day),
    week: only(period === 'week', s.week),
    month: only(period === 'month', s.month),
    layout: only(period === 'week' || period === undefined, s.layout),
    tab: only(keepsTab(s.view, period), s.tab),
  };
  return Object.fromEntries(Object.entries(search).filter(isSet));
}
