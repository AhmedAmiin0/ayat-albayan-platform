import { retryRefusalSchema } from '@ab/shared';
import { z } from 'zod';
import { apiErrorCode } from '../../../core/http';
import { retryTextsSchema, type RetryTexts } from './retry-refusal.schemas';

const reader = z.function({ input: [retryTextsSchema], output: z.string() });

/** Each refusal's i18n key; not_retryable has no words of its own. */
const REFUSAL_TEXT = z
  .record(retryRefusalSchema, reader)
  .readonly()
  .decode({
    not_retryable: (t) => t.common.error,
    auto_off: (t) => t.messages.errors.auto_off,
    expired: (t) => t.messages.errors.expired,
    stale: (t) => t.messages.retryRefusal.stale,
    uncertain_checking: (t) => t.messages.retryRefusal.uncertain_checking,
    broadcast_row: (t) => t.messages.retryRefusal.broadcast_row,
  });

/** Why the server refused a retry (409 with its refusal), else the generic error. */
export function retryRefusalText(error: unknown, texts: RetryTexts): string {
  const refusal = retryRefusalSchema.safeParse(apiErrorCode(error));
  return refusal.success ? REFUSAL_TEXT[refusal.data](texts) : texts.common.error;
}
