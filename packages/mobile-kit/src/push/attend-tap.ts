import { anyPushKindSchema } from '@ab/catalog';
import { instant } from '@ab/core';
import { z } from 'zod';
import { ATTEND_YES } from './ring-channel';

const attendKind = anyPushKindSchema.extract(['lesson_attend_ask', 'lesson_attend_ring']);

// A tapped response is untrusted JSON from the native module: only the attend button on a uuid
// lesson (and student) of an attendance kind, with the start it asked about, counts.
const attendTapSchema = z.object({
  actionIdentifier: z.literal(ATTEND_YES),
  notification: z.object({
    request: z.object({
      content: z.object({
        data: z.object({
          kind: attendKind,
          lessonId: z.uuid(),
          startsAt: instant,
          studentId: z.uuid().optional(),
        }),
      }),
    }),
  }),
});

const attendPushSchema = z.object({ kind: attendKind });

/** A push's data names the ask or a ring (the family app shows those in the foreground). */
export const isAttendPush = (data: unknown): boolean => attendPushSchema.safeParse(data).success;

const meetingPushSchema = z.object({ kind: anyPushKindSchema.extract(['meeting_live']) });

/** A push says that a meeting the family is invited to has started (docs/81 §4). */
export const isMeetingPush = (data: unknown): boolean => meetingPushSchema.safeParse(data).success;

/** A tap on the attend button of the ask or a ring (docs/76 §5): what it confirms, else null. */
export function attendYes(response: unknown) {
  const parsed = attendTapSchema.safeParse(response);
  return parsed.success ? parsed.data.notification.request.content.data : null;
}
