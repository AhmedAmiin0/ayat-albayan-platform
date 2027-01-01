import { clientRequestId, id, instant, localDate } from '@ab/core';
import { z } from 'zod';

/** This lesson only, or it and every later open lesson of its weekly rule. */
export const PLACE_SCOPES = ['one', 'remaining'] as const;
export const placeScopeSchema = z.enum(PLACE_SCOPES);
export type PlaceScope = z.infer<typeof placeScopeSchema>;

export const placeActionSchema = z.enum(['add', 'remove']);
export type PlaceAction = z.infer<typeof placeActionSchema>;

/** The lesson as the screen showed it: 409 lesson_changed once it is another. */
const seenSchema = z.object({
  startsAt: instant,
  endsAt: instant,
  teacherId: id(),
  ruleId: id().nullable(),
  studentIds: z.array(id()).min(1),
  /** How many lessons the choice touches: 0 when a student leaves a weekly rule whose lessons
   * from here on do not hold them. */
  lessons: z.int().min(0),
});
export type PlaceSeen = z.infer<typeof seenSchema>;

export const studentRemoveSchema = z.object({
  studentId: id(),
  scope: placeScopeSchema,
  seen: seenSchema,
  clientRequestId,
});
export type StudentRemove = z.infer<typeof studentRemoveSchema>;

export const studentAddSchema = studentRemoveSchema.extend({
  /** true: on the student's own package; false: never, whatever the outcome. */
  counted: z.boolean(),
});
export type StudentAdd = z.infer<typeof studentAddSchema>;

export const placeQuerySchema = z.object({ studentId: id(), action: placeActionSchema });
export type PlaceQuery = z.infer<typeof placeQuerySchema>;

/** One value per choice of PLACE_SCOPES. */
const perScope = <T extends z.ZodType>(value: T) => z.object({ one: value, remaining: value });

const placePackageSchema = z.object({
  lessons_left: z.number().int(),
  lessons_total: z.number().int(),
  /** Open lessons ahead that count on it already, without the ones the choice covers. */
  booked: perScope(z.number().int()),
  /** The first day any package of the student counts from (v_package_lessons). */
  starts_on: localDate,
  /** The lesson is before that day: it will not count until the start is moved back. */
  early: z.boolean(),
});
export type PlacePackage = z.infer<typeof placePackageSchema>;

export const placePreviewSchema = z.object({
  /** Lessons the second choice touches; null when the lesson has no weekly rule still running. */
  remaining: z.number().int().nullable(),
  /** The weekly rule carries this student's package, so they never leave the remaining ones. */
  owner: z.boolean(),
  /** The student's running package; null without one. */
  package: placePackageSchema.nullable(),
  /** One of the lessons the choice covers has files or voice notes the added family will see. */
  has_files: perScope(z.boolean()),
  /** The family of an added student gets the booking confirmation. */
  family_told: z.boolean(),
});
export type PlacePreview = z.infer<typeof placePreviewSchema>;

/** A student of the lesson or of its weekly rule, as whoever books sees their place. */
export const placedStudentSchema = z.object({
  id: id(),
  name: z.string(),
  code: z.string().nullable(),
  /** false: the place does not use the student's package. */
  counted: z.boolean(),
  /** false: only on the weekly rule, not on this lesson. */
  on_lesson: z.boolean(),
});
export type PlacedStudentView = z.infer<typeof placedStudentSchema>;
export const placedStudentsSchema = z.object({ students: z.array(placedStudentSchema) });

export const placeResultSchema = z.object({
  lessons: z.number().int(),
  family_told: z.boolean(),
});
export type PlaceResult = z.infer<typeof placeResultSchema>;
