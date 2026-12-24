import { ApiError } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { contactErrorText, lastWriteError } from '@/inbox/leads/crm/contacts/contact-errors';

const C = t.crm.contacts.common.errors;
const P = t.crm.contacts.common.errors;

test.each([
  ['handle_taken', C.handle_taken],
  ['tag_name_taken', C.tag_name_taken],
  ['phone_taken', P.phone_taken],
  ['field_name_taken', P.field_name_taken],
  ['choices_removed', P.choices_removed],
  ['too_many_columns', P.too_many_columns],
  ['not_csv', C.not_csv],
])('the code %s reads in words', (code, text) => {
  expect(contactErrorText(new ApiError(409, { code }))).toBe(text);
});

test('a code named only in a validation issue is found too', () => {
  const body = { code: 'validation_failed', issues: [{ message: 'choices_removed' }] };
  expect(contactErrorText(new ApiError(400, body))).toBe(P.choices_removed);
});

test('anything else is the generic failure', () => {
  expect(contactErrorText(new ApiError(500, { code: 'boom' }))).toBe(C.failed);
  expect(contactErrorText(new TypeError('Network request failed'))).toBe(C.failed);
});

test('only the latest attempt’s failure is shown: a new attempt clears the old error', () => {
  const failed = { isError: true, error: new ApiError(409, { code: 'phone_taken' }) };
  const older = { ...failed, submittedAt: 1 };
  const newer = { isError: false, error: null, submittedAt: 2 };
  expect(lastWriteError([older, newer])).toBeNull();
  expect(lastWriteError([newer, { ...failed, submittedAt: 3 }])).toBe(P.phone_taken);
  expect(lastWriteError([])).toBeNull();
});
