import { ANSWER_KEYS_HEADER, REPLAYED_KEY } from '@ab/shared';
import { z } from 'zod';
import type { AnswerKeys } from './replayed-key.types';

const HEADER = ANSWER_KEYS_HEADER.toLowerCase();
const named = z.object({ [HEADER]: z.literal(REPLAYED_KEY) });

/** The request's X-AB-Answers header; any other value names no key. */
export const answerKeysSchema = z
  .record(z.string(), z.unknown())
  .transform((headers): AnswerKeys => ({ replayed: named.safeParse(headers).success }));

/** The answer as this client reads it: one that does not name `replayed` never gets it. */
export function forClient<T extends { replayed?: boolean | undefined }>(
  { replayed, ...answer }: T,
  keys: AnswerKeys,
): Omit<T, 'replayed'> & { replayed?: boolean | undefined } {
  return keys.replayed ? { ...answer, replayed } : answer;
}
