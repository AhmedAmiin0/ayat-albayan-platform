import { type CrmAnswerError, crmAnswerErrorSchema } from '@ab/shared';
import { z } from 'zod';
import { httpError } from '@/common/http/errors';
import { type AnswerFailure, answerFailureSchema } from '@/modules/messaging/numbers/crm/ai/answer';

/** The key is the admin's to fix (409); the provider's own trouble is 503. */
const FAILURE_HTTP = z
  .record(answerFailureSchema, z.object({ status: z.number(), code: crmAnswerErrorSchema }))
  .readonly()
  .decode({
    missing_key: { status: 409, code: 'answers_key_missing' },
    bad_key: { status: 409, code: 'answers_key_bad' },
    busy: { status: 503, code: 'answers_provider_busy' },
    timeout: { status: 503, code: 'answers_provider_timeout' },
    unreachable: { status: 503, code: 'answers_provider_unreachable' },
    bad_answer: { status: 503, code: 'answers_bad_answer' },
  });

export const failureError = (failure: AnswerFailure) => {
  const { status, code } = FAILURE_HTTP[failure];
  return httpError(status, code);
};

export const refuse = (code: CrmAnswerError, status = 409) => httpError(status, code);
