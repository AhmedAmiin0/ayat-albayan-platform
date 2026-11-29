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

/**
 * The checks before PUT /me/password (R-ACC-04): the current password typed, the new one long
 * enough (the API's minimum still decides), and the confirmation equal to it. Empty when sendable.
 */
export function passwordChecks(
  { current, next, confirm }: PasswordDraft,
  min = DEFAULT_PASSWORD_MIN,
): AccountFieldErrors {
  const e = t.account.errors;
  const found: AccountFieldErrors = {};
  if (current === '') found.current_password = e.password_required;
  const problem = passwordProblem(next, min);
  if (problem) found.new_password = problemMessage(problem);
  if (!found.new_password && current !== '' && next === current)
    found.new_password = e.password_same;
  if (confirm !== next) found.confirm = t.account.password.mismatch;
  return found;
}
