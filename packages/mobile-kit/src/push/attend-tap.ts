import { z } from 'zod';
import { ATTEND_YES } from './ring-channel';

// A push's data is untrusted JSON: only a uuid lesson (and student) of an attendance kind counts.
const attendData = z.object({
  kind: z.enum(['lesson_attend_ask', 'lesson_attend_ring']),
  lessonId: z.uuid(),
  studentId: z.uuid().optional(),
});

/** A tap on the attend button of the ask or a ring (docs/76 §5): what it confirms, else null. */
export function attendYes(action: string, data: unknown) {
  const parsed = attendData.safeParse(data);
  return action === ATTEND_YES && parsed.success ? parsed.data : null;
}
