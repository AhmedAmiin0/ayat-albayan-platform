import { instant, localDate, timeOfDay, timeZone } from '@ab/core';
import { conflictKindSchema, outsideSlotsQuerySchema } from '@ab/schedule';
import { z } from 'zod';

/** Longest course the picker plans: 28 weeks (docs/75 §API). */
export const WEEKLY_SLOTS_MAX_WEEKS = 28;

/**
 * GET /booking/weekly-slots: the grid fields of GET slots, the course zone, the first lesson's
 * local date and how many weeks the course runs. excludeCourse reads the course of studentIds,
 * so it comes with them.
 */
export const weeklySlotsQuerySchema = outsideSlotsQuerySchema
  .pick({
    teacherId: true,
    durationMin: true,
    studentIds: true,
    stepMin: true,
    excludeCourse: true,
  })
  .extend({
    /** At least 30: 28 weeks × 7 days × 48 starts = 9,408 starts checked at most. */
    stepMin: z.coerce.number().int().min(30).max(180).optional(),
    tz: timeZone,
    from: localDate,
    weeks: z.coerce.number().int().min(1).max(WEEKLY_SLOTS_MAX_WEEKS),
  })
  .refine((q) => q.excludeCourse === undefined || (q.studentIds ?? []).length > 0, {
    path: ['studentIds'],
    message: 'excludeCourse needs the course’s student',
  });
export type WeeklySlotsQuery = z.output<typeof weeklySlotsQuerySchema>;

/** One course week on which this weekday and time clashes, and why. */
export const weeklyBusyDateSchema = z.object({
  date: localDate,
  kinds: z.array(conflictKindSchema).min(1),
});
export type WeeklyBusyDate = z.infer<typeof weeklyBusyDateSchema>;

/** A wall-clock start in the course zone; busy [] = free every week of the course. */
export const weeklyTimeSchema = z.object({
  time: timeOfDay,
  busy: z.array(weeklyBusyDateSchema),
});
export type WeeklyTime = z.infer<typeof weeklyTimeSchema>;

/** One weekday (0 = Sunday) with its starts in time order. */
export const weeklyDaySchema = z.object({
  weekday: z.int().min(0).max(6),
  times: z.array(weeklyTimeSchema),
});
export type WeeklyDay = z.infer<typeof weeklyDaySchema>;

/** GET /booking/weekly-slots (sales: /sales/booking/weekly-slots). */
export const weeklySlotsResponseSchema = z.object({
  /** The server's clock when it built the read: the only «now» the client knows. */
  server_now: instant,
  /** The first day read: the asked day, never before today in the course zone. */
  from: localDate,
  /** The day after the last one read (from + weeks × 7). */
  to: localDate,
  teacher_tz: z.string().min(1),
  step_min: z.int().positive(),
  days: z.array(weeklyDaySchema),
});
export type WeeklySlotsResponse = z.infer<typeof weeklySlotsResponseSchema>;
