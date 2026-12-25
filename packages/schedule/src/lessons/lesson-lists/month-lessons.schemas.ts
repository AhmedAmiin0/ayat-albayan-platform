import { lessonStatusSchema } from '@ab/catalog';
import { id } from '@ab/core';
import { z } from 'zod';
import { overviewTeacherSchema } from './lesson-lists.schemas';

// GET /lessons/month: the month grid in whole weeks (up to 42 days, about 565 lessons) with only
// what a month cell draws; no working hours, notes, links or money.

/** One lesson of the grid: its time, status, badges, teacher and students' names. */
export const monthLessonSchema = z.object({
  id: id(),
  starts_at: z.string(),
  ends_at: z.string(),
  status: lessonStatusSchema,
  teacher_id: id(),
  trial: z.boolean(),
  makeup: z.boolean(),
  students: z.array(z.object({ id: id(), name: z.string() })),
});
export type MonthLesson = z.infer<typeof monthLessonSchema>;

/** The teachers the filters need: names, gender and programmes. */
export const monthTeacherSchema = overviewTeacherSchema.pick({
  id: true,
  display_name_ar: true,
  display_name_en: true,
  gender: true,
  programs: true,
});
export type MonthTeacher = z.infer<typeof monthTeacherSchema>;

export const scheduleMonthSchema = z.object({
  from: z.string(),
  to: z.string(),
  teachers: z.array(monthTeacherSchema),
  /** Every status, by starts_at. */
  lessons: z.array(monthLessonSchema),
});
export type ScheduleMonth = z.infer<typeof scheduleMonthSchema>;
