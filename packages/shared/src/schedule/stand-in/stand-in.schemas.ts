import { GENDERS, PROGRAMS } from '@ab/catalog';
import { id, instant, timeOfDay, timeZone } from '@ab/core';
import { lessonViewSchema } from '@ab/schedule';
import { z } from 'zod';

const gender = z.enum(GENDERS);
const namedRef = z.object({ id: id(), name: z.string() });

/** What a row asks a teacher for. A leave asks lesson by lesson; other sources use the rest. */
export const COVER_WAYS = ['course', 'rule', 'lesson', 'group'] as const;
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
export const coverStudentSchema = namedRef.extend({
  gender: gender.nullable(),
  /** Whose child: how many families a decision is told to. */
  guardian_id: id().nullable(),
});
export type CoverStudent = z.infer<typeof coverStudentSchema>;

/** The teacher proposed for a row, with the reason the row gives for the choice. */
export const coverTeacherSchema = namedRef.extend({
  avatar_url: z.string().nullable(),
  gender,
  /** The lesson is this teacher's own: a stand-in holds it now. */
  is_regular: z.boolean(),
  taught_before: z.boolean(),
  /** Without one nothing reaches them: the office phones. */
  has_login: z.boolean(),
});
export type CoverTeacher = z.infer<typeof coverTeacherSchema>;

const isForSomebody = (row: { students: unknown[]; group: unknown }): boolean =>
  row.students.length > 0 || row.group !== null;

/**
 * A lesson may hold several students and belongs to no group in the database, so a row lists its
 * students; `group` stays null until groups exist.
 */
export const coverRowSchema = z
  .object({
    students: z.array(coverStudentSchema),
    group: namedRef.nullable(),
    programs: z.array(z.enum(PROGRAMS)),
    /** The next lesson, whole, as today's move sheet reads it: the one to move, cancel or keep. */
    lesson: lessonViewSchema,
    /** Whether the teacher who holds the lesson now can be told. */
    teacher_has_login: z.boolean(),
    /** The time the family asked for, without an answer yet: 409 proposal_pending until then. */
    asked_time: instant.nullable(),
    /** Its hour has come: only cancel and as usual are left (docs/83 §5.8). */
    started: z.boolean(),
    /** null for a single lesson. */
    days: z.array(courseHourSchema).nullable(),
    way: coverWaySchema,
    /** null: nobody fits. Accepting every proposal of a list books nobody twice. */
    proposed: coverTeacherSchema.nullable(),
  })
  .refine(isForSomebody, { message: 'students_needed', path: ['students'] });
export type CoverRow = z.infer<typeof coverRowSchema>;

/** Lessons and courses without a teacher to hold them, whatever the cause; `next` = the first. */
export const coverListSchema = z.object({
  server_now: instant,
  /** Lessons, not students: a lesson of several students counts once. */
  left: z.int().min(0),
  next: instant.nullable(),
  rows: z.array(coverRowSchema),
});
export type CoverList = z.infer<typeof coverListSchema>;

/** Everybody the rule allows for one lesson, best first (docs/83 §5.5). */
export const standInTeacherSchema = coverTeacherSchema.extend({
  lessons_that_day: z.int().min(0),
  /** Of the academy's week, Saturday to Friday. */
  lessons_that_week: z.int().min(0),
  /** One more student passes the teacher's maximum: a hint, never a refusal. */
  over_max: z.boolean(),
});
export type StandInTeacherRow = z.infer<typeof standInTeacherSchema>;

export const standInTeachersSchema = z.object({
  server_now: instant,
  /** Who the answer is for, and whether the teacher who holds the lesson now can be told. */
  students: z.array(coverStudentSchema),
  teacher_has_login: z.boolean(),
  /** The lesson cannot go back: its own teacher is still away at this hour (docs/83 §5.3). */
  regular_on_leave: z.boolean().optional(),
  items: z.array(standInTeacherSchema),
});
export type StandInTeachers = z.infer<typeof standInTeachersSchema>;
