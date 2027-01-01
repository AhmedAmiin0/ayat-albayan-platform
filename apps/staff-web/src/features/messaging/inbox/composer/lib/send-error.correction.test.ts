import { describe, expect, it } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { sendErrorCodeText, sendErrorText } from './send-error';

const e = t.inbox.correction.errors;

describe('«تعديل»: the API’s refusals in words', () => {
  it('maps each correction code', () => {
    expect(sendErrorText(new ApiError(400, { code: 'correction_not_in_thread' }))).toBe(
      e.correction_not_in_thread,
    );
    expect(sendErrorText(new ApiError(400, { code: 'not_correctable' }))).toBe(e.not_correctable);
    expect(sendErrorText(new ApiError(403, { code: 'not_your_message' }))).toBe(e.not_your_message);
  });

  it('round 4: another number (409) and a prefixed text too long (400) say why', () => {
    const other = new ApiError(409, { code: 'correction_other_number' });
    expect(sendErrorText(other)).toBe(e.correction_other_number);
    expect(sendErrorText(new ApiError(400, { code: 'too_long' }))).toBe(e.too_long);
  });

  it('a number hidden from a teacher (400) says what to do with the dots', () => {
    const text = sendErrorText(new ApiError(400, { code: 'number_hidden' }));
    expect(text).toContain('•••');
    expect(text).toBe(e.number_hidden);
  });

  it('a stored code too (a remounted box), the send’s own codes unchanged', () => {
    expect(sendErrorCodeText('not_correctable')).toBe(e.not_correctable);
    expect(sendErrorCodeText('session_closed')).toBe(t.inbox.error.session_closed);
  });
});
