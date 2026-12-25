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

/** The words a refusal needs, as both apps' crm.automations hold them. */
export interface AutomationErrorWords {
  errors: Record<
    'stale' | 'state_changed' | 'no_version' | 'not_team' | 'already_running' | 'generic',
    string
  >;
  followUpsActive: string;
  offline: string;
}

const PICK: Record<AutomationErrorKey, (w: AutomationErrorWords) => string> = {
  stale: (w) => w.errors.stale,
  state_changed: (w) => w.errors.state_changed,
  no_version: (w) => w.errors.no_version,
  not_team: (w) => w.errors.not_team,
  already_running: (w) => w.errors.already_running,
  followUpsActive: (w) => w.followUpsActive,
  offline: (w) => w.offline,
  generic: (w) => w.errors.generic,
};

/** A failed write's words; null when nothing failed. */
export function automationErrorText(error: unknown, words: AutomationErrorWords): string | null {
  if (error === null || error === undefined) return null;
  return PICK[automationErrorKey(error)](words);
}
