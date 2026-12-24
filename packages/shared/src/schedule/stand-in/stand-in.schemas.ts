import { GENDERS, PROGRAMS } from '@ab/catalog';
import { id, instant, timeOfDay, timeZone } from '@ab/core';
import { z } from 'zod';

const gender = z.enum(GENDERS);
const personRef = z.object({ id: id(), name: z.string() });

/** What a row asks for: one lesson, or the whole course from its next lesson on. */
export const COVER_WAYS = ['course', 'lesson'] as const;
export const coverWaySchema = z.enum(COVER_WAYS);
export type CoverWay = z.infer<typeof coverWaySchema>;

/** One weekly hour of a course, wall clock in `tz`; weekday 0 = Sunday. */
export const courseHourSchema = z.object({
  weekday: z.int().min(0).max(6),
  start_time: timeOfDay,
  tz: timeZone,
});
export type CourseHour = z.infer<typeof courseHourSchema>;

/** `gender` null: nobody entered it, and only women are proposed. Never a phone. */
export const coverStudentSchema = personRef.extend({ gender: gender.nullable() });
export type CoverStudent = z.infer<typeof coverStudentSchema>;

/** The teacher proposed for a row, with the reason the row gives for the choice. */
export const coverTeacherSchema = personRef.extend({
  avatar_url: z.string().nullable(),
  gender,
  taught_before: z.boolean(),
});
export type CoverTeacher = z.infer<typeof coverTeacherSchema>;

export const coverRowSchema = z.object({
  /** More than one for a group lesson: one decision covers them all. */
  students: z.array(coverStudentSchema).min(1),
  programs: z.array(z.enum(PROGRAMS)),
  /** The next lesson: the one to move, cancel or keep. */
  lesson: z.object({ id: id(), starts_at: instant, ends_at: instant }),
  /** null for a single lesson. */
  days: z.array(courseHourSchema).nullable(),
  way: coverWaySchema,
  /** null: nobody fits. Accepting every proposal of a list books nobody twice. */
  proposed: coverTeacherSchema.nullable(),
});
export type CoverRow = z.infer<typeof coverRowSchema>;

/** Lessons and courses without a teacher to hold them, whatever the cause; `next` = the first. */
export const coverListSchema = z.object({
  server_now: instant,
  left: z.int().min(0),
  next: instant.nullable(),
  rows: z.array(coverRowSchema),
});
export type CoverList = z.infer<typeof coverListSchema>;

/** Everybody the rule allows for one lesson, best first (docs/81 §5.5). */
export const standInTeacherSchema = coverTeacherSchema.extend({
  lessons_that_day: z.int().min(0),
  /** One more student passes the teacher's maximum: a hint, never a refusal. */
  over_max: z.boolean(),
});
export type StandInTeacherRow = z.infer<typeof standInTeacherSchema>;

export const standInTeachersSchema = z.object({
  server_now: instant,
  items: z.array(standInTeacherSchema),
});
export type StandInTeachers = z.infer<typeof standInTeachersSchema>;
