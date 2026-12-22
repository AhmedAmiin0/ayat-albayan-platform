import { instant } from '@ab/core';
import { z } from 'zod';

/** ok: reopen; over: ends_at has passed (409 reopen_closed); closed: cancelled or moved (410). */
export const REOPEN_VERDICTS = ['ok', 'over', 'closed'] as const;
export const reopenVerdictSchema = z.enum(REOPEN_VERDICTS);
export type ReopenVerdict = z.infer<typeof reopenVerdictSchema>;

/**
 * POST /lessons/:id/room/reopen. reopened false: the room was not ended (nothing changed).
 * end_opens_at and server_now let the room show the end again from the server's clock (rule 22).
 */
export const lessonReopenResultSchema = z.object({
  endedAt: instant.nullable(),
  reopened: z.boolean(),
  end_opens_at: instant,
  server_now: instant,
});
export type LessonReopenResult = z.infer<typeof lessonReopenResultSchema>;

/**
 * The body of a 410 lesson_ended join. reopen_until: ends_at while the teacher may still reopen
 * the room, else null; absent from an older server. may_reopen: a signed-in staff join's own
 * right to reopen (the lesson's teacher or an admin); absent for the family and an older server.
 */
export const roomEndedRefusalSchema = z.object({
  code: z.literal('lesson_ended'),
  reopen_until: instant.nullable().optional(),
  server_now: instant.optional(),
  may_reopen: z.boolean().optional(),
});
export type RoomEndedRefusal = z.infer<typeof roomEndedRefusalSchema>;
