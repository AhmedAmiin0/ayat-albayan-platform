import { ApiError, t } from '@ab/mobile-kit';
import { UploadError } from '@ab/client-core';
import { packageErrorText, salesErrorText, transferProblem } from './sales-errors';

test('the API codes in her words', () => {
  expect(salesErrorText(new ApiError(403, { code: 'not_your_student' }))).toBe(t.salesMoney.error.not_your_student);
  expect(salesErrorText(new ApiError(410, { code: 'media_expired' }))).toBe(t.salesMoney.error.media_expired);
  expect(salesErrorText(new ApiError(409, { code: 'client_request_reused' }))).toBe(
    t.salesMoney.error.client_request_reused,
  );
  expect(salesErrorText(new ApiError(400, { code: 'discount_not_allowed' }))).toBe(t.salesMoney.error.discount_not_allowed);
});

test('a man picked for a girl says that women teach girls (R-OPEN)', () => {
  const refused = new ApiError(409, { code: 'gender_rule' });
  expect(salesErrorText(refused)).toBe(t.genderRule.refused);
});

test('the start-date and attachment codes, also as a validation issue', () => {
  for (const code of ['start_date_not_allowed', 'start_date_past', 'start_date_too_old', 'used_before_not_allowed', 'used_before_needs_past_start', 'used_before_too_many', 'attachment_path', 'attachment_type', 'attachment_in_use'] as const) {
    expect(salesErrorText(new ApiError(400, { code }))).toBe(t.salesMoney.error[code]);
  }
  const issues = [{ path: 'x', message: 'nope' }, { path: 'attachments', message: 'too_many_attachments' }];
  expect(salesErrorText(new ApiError(400, { message: 'validation_failed', issues }))).toBe(
    t.salesMoney.error.too_many_attachments,
  );
});

test('currency_mismatch names the package currency from the body', () => {
  const text = salesErrorText(new ApiError(400, { code: 'currency_mismatch', currency: 'SAR' }));
  expect(text).toBe(t.salesMoney.error.currency_mismatch.replace('{currency}', 'SAR'));
  expect(text).toContain('SAR');
  expect(text).not.toContain('{currency}');
});

test('a package cancelled meanwhile says so, not «try again»', () => {
  const error = new ApiError(409, { code: 'subscription_cancelled' });
  expect(salesErrorText(error)).toBe(t.payments.error.subscription_cancelled);
});

test('a package that is not there any more says so, not «try again»', () => {
  const error = new ApiError(404, { code: 'subscription_not_found' });
  expect(salesErrorText(error)).toBe(t.payments.error.subscription_not_found);
});

test('the transfer form: a package that left the list replaces an older «try again»', () => {
  const offline = new TypeError('Network request failed');
  const cancelled = new ApiError(409, { code: 'subscription_cancelled' });
  const line = (error: Error | null, gone: boolean) =>
    transferProblem({ error, saving: false, gone });
  expect(line(null, false)).toBeUndefined();
  expect(line(offline, false)).toBe(t.payments.mobile.offline);
  expect(line(null, true)).toBe(t.salesMoney.noLongerDue);
  expect(line(offline, true)).toBe(t.salesMoney.noLongerDue);
  expect(line(cancelled, true)).toBe(t.payments.error.subscription_cancelled);
  expect(transferProblem({ error: null, saving: true, gone: true })).toBeUndefined();
});

test('no answer, a failed upload, an unknown code', () => {
  expect(salesErrorText(new TypeError('Network request failed'))).toBe(t.payments.mobile.offline);
  expect(salesErrorText(new UploadError('x'))).toBe(t.payments.mobile.uploadFailed);
  expect(salesErrorText(new ApiError(500, null))).toBe(t.salesMoney.error.generic);
  expect(salesErrorText(new ApiError(400, { code: 'nope' }))).toBe(t.salesMoney.error.generic);
});

test('a package save without an answer speaks of the package, any other failure in her words', () => {
  const offline = new TypeError('Network request failed');
  expect(packageErrorText(offline)).toBe(t.subscriptions.mobile.offline);
  const refused = new ApiError(403, { code: 'not_your_student' });
  expect(packageErrorText(refused)).toBe(t.salesMoney.error.not_your_student);
});
