import { describe, expect, it } from 'vitest';
import { passwordChangeIssues } from '../../..';

const draft = (current_password: string, new_password: string, confirm = new_password) => ({
  current_password,
  new_password,
  confirm,
});
const at = (path: string, message: string) => ({ path, message });

describe('passwordChangeIssues (R-ACC-04)', () => {
  it('sendable: nothing found', () => {
    expect(passwordChangeIssues(draft('old-secret', 'new-secret'))).toEqual([]);
  });

  it('the confirmation must match', () => {
    expect(passwordChangeIssues(draft('old-secret', 'new-secret', 'new-secreT'))).toEqual([
      at('confirm', 'mismatch'),
    ]);
  });

  it('current required, new too short (passwordProblem with the minimum)', () => {
    expect(passwordChangeIssues(draft('', 'short'))).toEqual([
      at('current_password', 'password_required'),
      at('new_password', 'password_too_short'),
    ]);
    expect(passwordChangeIssues(draft('x', 'abcd'), 4)).toEqual([]);
  });

  it('everything blank: current and new required, the confirmation matches', () => {
    expect(passwordChangeIssues(draft('', ''))).toEqual([
      at('current_password', 'password_required'),
      at('new_password', 'new_required'),
    ]);
  });

  it('blank, too long and same as the current one', () => {
    expect(passwordChangeIssues(draft('a', '  '))).toEqual([at('new_password', 'new_required')]);
    const long = 'x'.repeat(300);
    expect(passwordChangeIssues(draft('old', long))).toEqual([
      at('new_password', 'password_too_long'),
    ]);
    expect(passwordChangeIssues(draft('same-pass-1', 'same-pass-1'))).toEqual([
      at('new_password', 'password_same'),
    ]);
  });

  it('a too short new password equal to the current one reads as too short', () => {
    expect(passwordChangeIssues(draft('short', 'short'))).toEqual([
      at('new_password', 'password_too_short'),
    ]);
  });

  it('a mismatch beside a new password problem lists both', () => {
    expect(passwordChangeIssues(draft('old', 'new-pass-1', 'new-pass-2'))).toEqual([
      at('confirm', 'mismatch'),
    ]);
    expect(passwordChangeIssues(draft('old', 'short', 'other'))).toEqual([
      at('new_password', 'password_too_short'),
      at('confirm', 'mismatch'),
    ]);
  });

  it('the cases the web checked: short, mismatch, sendable', () => {
    expect(passwordChangeIssues(draft('old', 'short'))).toEqual([
      at('new_password', 'password_too_short'),
    ]);
    expect(passwordChangeIssues(draft('old', 'new-pass-1'))).toEqual([]);
  });
});
