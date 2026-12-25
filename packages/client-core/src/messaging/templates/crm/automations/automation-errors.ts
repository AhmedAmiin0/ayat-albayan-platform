import { z } from 'zod';
import { apiErrorCode, ApiError } from '../../../../core/http';
import type { AutomationErrorKey } from './automations-api.types';

const CODES = [
  'stale',
  'state_changed',
  'no_version',
  'not_team',
  'already_running',
  'follow_ups_active',
] as const;
const codeSchema = z.enum(CODES);

const WORDS = z
  .record(
    codeSchema,
    z.enum([
      'stale',
      'state_changed',
      'no_version',
      'not_team',
      'already_running',
      'followUpsActive',
    ]),
  )
  .readonly()
  .decode({
    stale: 'stale',
    state_changed: 'state_changed',
    no_version: 'no_version',
    not_team: 'not_team',
    already_running: 'already_running',
    follow_ups_active: 'followUpsActive',
  });

/** The words of a failed write: a named refusal, «offline» with no answer at all, else generic. */
export function automationErrorKey(error: unknown): AutomationErrorKey {
  if (!(error instanceof ApiError)) return error instanceof TypeError ? 'offline' : 'generic';
  const code = codeSchema.safeParse(apiErrorCode(error));
  return code.success ? WORDS[code.data] : 'generic';
}
