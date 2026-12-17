import { z } from 'zod';
import { ATTEND_YES } from './ring-channel';

// A tapped response is untrusted JSON from the native module: only the attend button on a uuid
// lesson (and student) of an attendance kind counts.
const attendTapSchema = z.object({
  actionIdentifier: z.literal(ATTEND_YES),
  notification: z.object({
    request: z.object({
      content: z.object({
        data: z.object({
          kind: z.enum(['lesson_attend_ask', 'lesson_attend_ring']),
          lessonId: z.uuid(),
          studentId: z.uuid().optional(),
        }),
      }),
    }),
  }),
});

/** A tap on the attend button of the ask or a ring (docs/76 §5): what it confirms, else null. */
export function attendYes(response: unknown) {
  const parsed = attendTapSchema.safeParse(response);
  return parsed.success ? parsed.data.notification.request.content.data : null;
}
