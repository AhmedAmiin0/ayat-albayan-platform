import { issueText } from '@ab/client-core';
import { t } from '../../../lib/i18n/i18n';
import { passwordMessages } from '../password-messages';

const text = (message: string) => issueText([{ message }], t.common, passwordMessages());
const e = t.account.errors;

test.each([
  ['password_required', e.password_required],
  ['new_required', t.account.mobile.newRequired],
  ['password_too_short', e.password_too_short],
  ['password_too_long', e.password_too_long],
  ['password_same', e.password_same],
  ['mismatch', t.account.password.mismatch],
  ['wrong_password', e.wrong_password],
])('the code %s reads as before the route form', (code, before) => {
  expect(text(code)).toBe(before);
});
