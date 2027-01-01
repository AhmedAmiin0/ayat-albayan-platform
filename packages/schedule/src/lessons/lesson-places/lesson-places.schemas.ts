import { clientRequestId, id, instant } from '@ab/core';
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
  /** How many lessons the person was told the choice touches. */
  lessons: z.int().min(1),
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

export const placePreviewSchema = z.object({
  /** Lessons the second choice touches; null when the lesson has no weekly rule still running. */
  remaining: z.number().int().nullable(),
  /** The student's running package; null without one. */
  package: z.object({ lessons_left: z.number().int(), lessons_total: z.number().int() }).nullable(),
  /** The family of an added student gets the booking confirmation. */
  family_told: z.boolean(),
});
export type PlacePreview = z.infer<typeof placePreviewSchema>;

export const placeResultSchema = z.object({
  lessons: z.number().int(),
  family_told: z.boolean(),
});
export type PlaceResult = z.infer<typeof placeResultSchema>;
