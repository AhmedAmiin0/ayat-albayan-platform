import { DEFAULT_PASSWORD_MIN, passwordProblem, type PasswordProblem } from '@ab/shared';
import { t } from '../lib/i18n/i18n';
import type { AccountFieldErrors } from './account-errors';

interface PasswordDraft {
  current: string;
  next: string;
  confirm: string;
}

function problemMessage(problem: PasswordProblem): string {
  const e = t.account.errors;
  const messages: Readonly<Record<PasswordProblem, string>> = {
    blank: t.account.mobile.newRequired,
    too_short: e.password_too_short,
    too_long: e.password_too_long,
  };
  return messages[problem];
}

const reusesCurrent = ({ current, next }: PasswordDraft): boolean =>
  current !== '' && next === current;

/** The new password's error: its own problem first, then reusing the current one. */
function newPasswordError(draft: PasswordDraft, min: number): string | undefined {
  const problem = passwordProblem(draft.next, min);
  if (problem) return problemMessage(problem);
  return reusesCurrent(draft) ? t.account.errors.password_same : undefined;
}

/**
 * The checks before PUT /me/password (R-ACC-04): the current password typed, the new one long
 * enough (the API's minimum still decides), and the confirmation equal to it. Empty when sendable.
 */
export function passwordChecks(
  draft: PasswordDraft,
  min = DEFAULT_PASSWORD_MIN,
): AccountFieldErrors {
  const found: AccountFieldErrors = {};
  if (draft.current === '') found.current_password = t.account.errors.password_required;
  const newError = newPasswordError(draft, min);
  if (newError) found.new_password = newError;
  if (draft.confirm !== draft.next) found.confirm = t.account.password.mismatch;
  return found;
}
