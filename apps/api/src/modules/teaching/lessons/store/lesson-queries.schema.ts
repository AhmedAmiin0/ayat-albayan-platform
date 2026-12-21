import {
  lessonDayQuerySchema,
  lessonWindowQuerySchema,
  startOfLocalDay,
} from '@ab/schedule';
import { SETTING_DEFAULTS } from '@ab/settings';
import { addDays } from '@ab/time';
import type { z } from 'zod';
import { badRequest } from '@/common/http/errors';
import { parseOrThrow } from '@/common/http/http';
import type { LessonWindow } from '@/modules/teaching/lessons/lessons.repo';

const DAY_MS = 86_400_000;
/** The window is the page (R-NFR-08): at most 31 days per request (docs/10 §3 Lists). */
const MAX_RANGE_DAYS = 31;
/**
 * A teacher's own lessons: her month grid spans up to six whole weeks and her student file reads
 * 30 days either side of today, each in one request.
 */
export const TEACHER_MAX_RANGE_DAYS = 62;

/** A parsed `?from&to[&teacherId]` → [from, to); 400 range_too_large past `maxDays`. */
export function toWindow(
  q: z.output<typeof lessonWindowQuerySchema>,
  maxDays = MAX_RANGE_DAYS,
): LessonWindow {
  const w = { from: new Date(q.from), to: new Date(q.to), teacherId: q.teacherId };
  if (w.to.getTime() - w.from.getTime() > maxDays * DAY_MS) throw badRequest('range_too_large');
  return w;
}

/** `?from&to[&teacherId]` → [from, to); 400 validation_failed / range_too_large. */
export const parseWindow = (query: unknown): LessonWindow =>
  toWindow(parseOrThrow(lessonWindowQuerySchema, query));

/**
 * A parsed `?date&tz` → that local day, [00:00, next 00:00) in tz (DST days are 23 or 25 h). No
 * `tz` → `defaultTz` (settings.academy_timezone).
 */
export function toDay(
  q: z.output<typeof lessonDayQuerySchema>,
  defaultTz: string = SETTING_DEFAULTS.academy_timezone,
): LessonWindow {
  const { date, tz = defaultTz } = q;
  return { from: startOfLocalDay(date, tz), to: startOfLocalDay(addDays(date, 1), tz) };
}

export const parseDay = (query: unknown, defaultTz?: string): LessonWindow =>
  toDay(parseOrThrow(lessonDayQuerySchema, query), defaultTz);
