import {
  lessonDayQuerySchema,
  lessonWindowQuerySchema,
  startOfLocalDay,
} from '@ab/schedule';
import { SETTING_DEFAULTS } from '@ab/settings';
import { addDays } from '@ab/time';
import type { z } from 'zod';
import { boundedWindow, MAX_RANGE_DAYS } from '@/common/http/window-range';
import { parseOrThrow } from '@/common/http/http';
import type { LessonWindow } from '@/modules/teaching/lessons/lessons.repo';

/**
 * A teacher's own lessons: her month grid spans up to six whole weeks and her student file reads
 * 30 days either side of today, each in one request.
 */
export const TEACHER_MAX_RANGE_DAYS = 62;

/** A parsed `?from&to[&teacherId]` → [from, to); 400 range_too_large past `maxDays`. */
export const toWindow = (
  q: z.output<typeof lessonWindowQuerySchema>,
  maxDays = MAX_RANGE_DAYS,
): LessonWindow => boundedWindow(q, maxDays);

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
