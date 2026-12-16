import { z } from 'zod';
import { blankIsUnset } from './env.blank';

/**
 * docs/71 Part 2: the HMAC key of a teacher's thread refs (>= 32 chars, Vault or env). Unset =
 * the teacher WhatsApp inbox answers 503 and the WhatsApp mode cannot be chosen. Changing it
 * changes every ref: open teacher screens reload their chat list.
 */
export const THREAD_REF_SHAPE = {
  TEACHER_THREAD_REF_SECRET: z.preprocess(blankIsUnset, z.string().trim().min(32).optional()),
};
