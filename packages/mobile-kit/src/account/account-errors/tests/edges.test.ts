import { ApiError } from '../../../lib/http/api';
import { t } from '../../../lib/i18n/i18n';
import { accountErrors } from '../account-errors';

const e = t.account.errors;

describe('accountErrors with odd validation bodies', () => {
  test('confirm or missing paths land under form; a non-string message reads generic', () => {
    const body = {
      message: 'validation_failed',
      issues: [{ path: ['confirm'], message: 'name_too_short' }, { message: 'x' }],
    };
    expect(accountErrors(new ApiError(400, body))).toEqual({ form: e.name_too_short });
    const odd = { message: 'validation_failed', issues: [{ path: 'email.inner', message: 7 }] };
    expect(accountErrors(new ApiError(400, odd))).toEqual({ email: e.generic });
  });

  test('an empty issue list falls through to the domain code', () => {
    const body = { message: 'validation_failed', issues: [], code: 'email_taken' };
    expect(accountErrors(new ApiError(400, body))).toEqual({ email: e.email_taken });
  });

  test('a non-object body is the fallback', () => {
    expect(accountErrors(new ApiError(400, 'oops'), 'avatar')).toEqual({ avatar: e.avatar_path });
  });
});
