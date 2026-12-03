import type { ApiIssue } from '@ab/core';
import { DEFAULT_PASSWORD_MIN, passwordProblem } from '@ab/shared';
import { z } from 'zod';
import type { PasswordDraft } from './password-change.types';

const PROBLEM_CODE = z.record(z.string(), z.string()).readonly().decode({
  blank: 'new_required',
  too_short: 'password_too_short',
  too_long: 'password_too_long',
});

const isSame = (d: PasswordDraft) =>
  d.current_password !== '' && d.new_password === d.current_password;

function newPasswordCode(d: PasswordDraft, min: number): string | undefined {
  const problem = passwordProblem(d.new_password, min);
  if (problem !== null) return PROBLEM_CODE[problem];
  return isSame(d) ? 'password_same' : undefined;
}

/**
 * What the password change body schema cannot check (R-ACC-04): the confirmation, the minimum
 * (the API's own one still decides) and a new password unlike the current one. Each issue's
 * message is a code the form turns into text; none found means sendable.
 */
export function passwordChangeIssues(draft: PasswordDraft, min = DEFAULT_PASSWORD_MIN): ApiIssue[] {
  const found: (readonly [string, string | undefined])[] = [
    ['current_password', draft.current_password === '' ? 'password_required' : undefined],
    ['new_password', newPasswordCode(draft, min)],
    ['confirm', draft.confirm === draft.new_password ? undefined : 'mismatch'],
  ];
  return found.flatMap(([path, message]) => (message === undefined ? [] : [{ path, message }]));
}
