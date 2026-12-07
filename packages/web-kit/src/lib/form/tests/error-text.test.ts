import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { formErrorText } from '@ab/web-kit/lib/form/error-text';

it('reads no text for no issue', () => {
  expect(formErrorText([])).toBeUndefined();
});

it("prefers the form's own text over the shared one", () => {
  const issue = { message: 'name_too_short', code: 'too_small' };
  expect(formErrorText([[issue]], t.account.errors)).toBe(t.account.errors.name_too_short);
});

it.each([
  [{ message: 'x', code: 'invalid_type' }, t.common.required],
  [{ message: 'x', code: 'too_big' }, t.common.invalidValue],
  [{ message: 'no_answer' }, t.common.noAnswer],
  [{ message: 'bad_response' }, t.common.savedUnread],
  [{ message: 'not_a_number' }, t.common.phoneErrors.not_a_number],
  [{ message: 'empty' }, t.common.phoneErrors.invalid_length],
  [{ message: 'invalid_length' }, t.common.phoneErrors.invalid_length],
  [{ message: 'missing_country_code' }, t.common.phoneErrors.missing_country_code],
  [{ message: 'invalid_time' }, t.common.invalidTime],
  [{ message: 'invalid_time_zone' }, t.common.invalidTimeZone],
  [{ message: 'end_before_start' }, t.common.endBeforeStart],
  [{ message: 'phone_taken' }, t.common.error],
])('reads the shared text of %o when the form has none', (issue, text) => {
  expect(formErrorText([issue])).toBe(text);
});

it('reads the generic error for anything that is not an issue', () => {
  expect(formErrorText(['boom'], t.account.errors)).toBe(t.common.error);
});
