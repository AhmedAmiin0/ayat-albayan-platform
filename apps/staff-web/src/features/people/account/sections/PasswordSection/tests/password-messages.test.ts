import { issueText } from '@ab/client-core';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { passwordMessages } from '@/features/people/account/sections/PasswordSection/password-messages';

const E = t.account.errors;
const text = (message: string) => issueText([{ message }], t.common, passwordMessages());

describe('password change texts (R-ACC-04)', () => {
  it.each([
    ['password_required', E.password_required],
    ['new_required', t.account.web.newPasswordRequired],
    ['password_too_short', E.password_too_short],
    ['password_too_long', E.password_too_long],
    ['password_same', E.password_same],
    ['mismatch', t.account.password.mismatch],
    ['wrong_password', E.wrong_password],
  ])('the code %s reads as before the route form', (code, before) => {
    expect(text(code)).toBe(before);
  });
});
