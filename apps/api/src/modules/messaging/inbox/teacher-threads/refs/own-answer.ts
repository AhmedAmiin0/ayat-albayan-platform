import { textSendAnswerSchema } from '@ab/shared';
import { z } from 'zod';
import type { ThreadKeys } from '@/common/infra/crypto/thread-ref';
import { maskForTeacher } from './teacher-mask';

const textAnswer = textSendAnswerSchema.pick({ body: true, same_request: true });
const postedText = z.object({ text: z.string() });

/**
 * A teacher's answer, masked. The answer to a text she has just sent repeats that very text, number
 * and all: an app that finds another text there takes the send for unconfirmed and sends it again.
 */
export function answerForTeacher(answer: unknown, posted: unknown, keys: ThreadKeys): unknown {
  const masked = maskForTeacher(answer, keys);
  const sent = textAnswer.safeParse(answer).data?.body;
  const typed = postedText.safeParse(posted).data?.text.trim();
  const own = typed !== undefined && sent?.trim() === typed;
  return own ? Object.assign({}, masked, { body: sent }) : masked;
}
