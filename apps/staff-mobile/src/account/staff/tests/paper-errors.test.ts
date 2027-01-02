import { ApiError, UploadError } from '@ab/client-core';
import { STAFF_PAPER_ERRORS } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { fileProblem, sendFailure } from '@/account/staff/paper-errors';

const M = t.hr.phone.papers;

test('every refusal of the server has its own words, as a code or as a validation issue', () => {
  for (const code of STAFF_PAPER_ERRORS) {
    expect(sendFailure(new ApiError(409, { code }))).toBe(t.hr.papers.errors[code]);
  }
  const issue = { code: 'validation_failed', issues: [{ message: 'paper_too_large' }] };
  expect(sendFailure(new ApiError(400, issue))).toBe(t.hr.papers.errors.paper_too_large);
});

test('no answer at all: it may have arrived, so it asks to look before sending again', () => {
  expect(sendFailure(new TypeError('Network request failed'))).toBe(M.offline);
});

test('a broken upload or an unknown error: nothing of the server’s wording is shown', () => {
  expect(sendFailure(new UploadError('storage said no'))).toBe(M.sendFailed);
  expect(sendFailure(new ApiError(500, 'stack trace'))).toBe(M.sendFailed);
});

test.each([
  [{ mime: 'image/png', size: 10 }, null],
  [{ mime: 'application/pdf', size: 10 * 1024 * 1024 }, null],
  [{ mime: 'image/gif', size: 10 }, t.hr.papers.errors.paper_type],
  [{ mime: 'image/png', size: 10 * 1024 * 1024 + 1 }, t.hr.papers.errors.paper_too_large],
  [{ mime: 'image/png', size: 0 }, t.hr.papers.errors.paper_not_uploaded],
])('a file %j is checked before anything is sent: %s', (file, words) => {
  expect(fileProblem(file)).toBe(words);
});
