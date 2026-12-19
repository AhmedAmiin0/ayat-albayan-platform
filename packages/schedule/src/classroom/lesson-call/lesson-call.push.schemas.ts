import { instant } from '@ab/core';
import { z } from 'zod';
import { lessonCallDirectionSchema } from './lesson-call.schemas';

const flat = z.string().min(1).max(200);

/**
 * The data-only `lesson_call` push (docs/79 §5): no title, body or channel, so the phone's
 * headless task draws the call. Expo data values are strings.
 */
export const lessonCallPushDataSchema = z.object({
  kind: z.literal('lesson_call'),
  ringId: z.uuid(),
  lessonId: z.uuid(),
  studentId: z.uuid(),
  direction: lessonCallDirectionSchema,
  callerName: flat,
  startsAt: instant,
  lessonLabel: flat,
  token: z.string().min(32).max(128),
  ringSeconds: z.coerce.number().int().min(1).max(120),
});
export type LessonCallPushData = z.infer<typeof lessonCallPushDataSchema>;

/** Stops the ringing on every phone of the callee (answer, decline, join, leave, end). */
export const lessonCallCancelDataSchema = z.object({
  kind: z.literal('lesson_call_cancel'),
  ringId: z.uuid(),
});
export type LessonCallCancelData = z.infer<typeof lessonCallCancelDataSchema>;
