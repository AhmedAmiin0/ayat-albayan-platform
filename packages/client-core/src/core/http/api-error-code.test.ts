import { describe, expect, it } from 'vitest';
import { ApiError } from './api-error';
import { apiErrorCode, apiIssueMessages, knownApiCode, pdfPageRetryable } from './api-error-code';

describe('apiErrorCode', () => {
  it('reads the code of an API error body', () => {
    expect(apiErrorCode(new ApiError(410, { code: 'media_expired' }))).toBe('media_expired');
    expect(apiErrorCode(new ApiError(400, { code: 'validation_failed', issues: [{}] }))).toBe(
      'validation_failed',
    );
  });

  it.each([
    ['a network error', new TypeError('Network request failed')],
    ['a non-API error', new Error('x')],
    ['a text body', new ApiError(500, 'oops')],
    ['a body without a code', new ApiError(400, { message: 'validation_failed' })],
    ['a numeric code', new ApiError(400, { code: 7 })],
    ['no body', new ApiError(503, null)],
    ['a plain object with a code', { code: 'not_an_api_error' }],
  ])('is null for %s', (_, e) => {
    expect(apiErrorCode(e)).toBeNull();
  });
});

describe('apiIssueMessages', () => {
  it('lists the message of each issue that has one', () => {
    const issues = [{ path: 'a', message: 'too_long' }, { path: 'b' }, { message: 'paid_at_future' }];
    const e = new ApiError(400, { code: 'validation_failed', issues });
    expect(apiIssueMessages(e)).toEqual(['too_long', 'paid_at_future']);
  });

  it.each([
    ['a non-API error', new Error('x')],
    ['issues that are not a list', new ApiError(400, { issues: 'x' })],
    ['a text body', new ApiError(400, 'text body')],
    ['a body without issues', new ApiError(409, { code: 'conflict' })],
  ])('is empty for %s', (_, e) => {
    expect(apiIssueMessages(e)).toEqual([]);
  });
});

describe('knownApiCode', () => {
  const table: Readonly<Record<string, string | undefined>> = { reason_required: 'r', gone: 'g' };
  const failed = (body: unknown) => new ApiError(400, body);

  it('the code when the table knows it', () => {
    expect(knownApiCode(failed({ code: 'gone', issues: [{ message: 'reason_required' }] }), table)).toBe(
      'gone',
    );
  });

  it('else the first issue message the table knows', () => {
    const issues = [{ message: 'x' }, { message: 'reason_required' }];
    expect(knownApiCode(failed({ code: 'validation_failed', issues }), table)).toBe('reason_required');
    expect(knownApiCode(failed({ message: 'validation_failed', issues }), table)).toBe('reason_required');
  });

  it('null when nothing is known, and for a non-API error', () => {
    expect(knownApiCode(failed({ code: 'nope', issues: [{ message: 'x' }] }), table)).toBeNull();
    expect(knownApiCode(new TypeError('offline'), table)).toBeNull();
  });
});

describe('pdfPageRetryable (no retry storm while the sandbox is down)', () => {
  it.each([
    [new ApiError(503, { code: 'pdf_busy' }), true],
    [new ApiError(503, { code: 'pdf_render_failed' }), true],
    [new ApiError(503, null), true],
    [new ApiError(503, { code: 'pdf_unavailable' }), false],
    [new ApiError(422, { code: 'pdf_no_preview' }), false],
    [new Error('network'), false],
  ])('%o → %s', (e, retry) => {
    expect(pdfPageRetryable(e)).toBe(retry);
  });
});
