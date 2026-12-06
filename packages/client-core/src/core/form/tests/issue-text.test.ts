import { describe, expect, it } from 'vitest';
import { issueText, type CommonFormTexts } from '..';

const COMMON: CommonFormTexts = {
  required: 'required',
  invalidValue: 'invalid',
  invalidTime: 'time',
  invalidTimeZone: 'zone',
  endBeforeStart: 'order',
  noAnswer: 'silent',
  savedUnread: 'unread',
  error: 'error',
  phoneErrors: { not_a_number: 'nan', invalid_length: 'length', missing_country_code: 'country' },
};

describe('issueText', () => {
  it('reads no text for no issue', () => {
    expect(issueText([], COMMON)).toBeUndefined();
  });

  it("prefers the form's own text, even in a nested error list", () => {
    const own = { name_too_short: 'short' };
    expect(issueText([[{ message: 'name_too_short', code: 'too_small' }]], COMMON, own)).toBe(
      'short',
    );
  });

  it.each([
    [{ message: 'x', code: 'invalid_type' }, 'required'],
    [{ message: 'x', code: 'too_big' }, 'invalid'],
    [{ message: 'invalid_time' }, 'time'],
    [{ message: 'invalid_time_zone' }, 'zone'],
    [{ message: 'end_before_start' }, 'order'],
    [{ message: 'not_a_number' }, 'nan'],
    [{ message: 'empty' }, 'length'],
    [{ message: 'missing_country_code' }, 'country'],
    [{ message: 'no_answer' }, 'silent'],
    [{ message: 'bad_response' }, 'unread'],
    [{ message: 'phone_taken' }, 'error'],
  ])('reads the shared text of %o when the form has none', (issue, text) => {
    expect(issueText([issue], COMMON, {})).toBe(text);
  });

  it("reads the form's own text of a kind when it has none for the message", () => {
    const own = { required: 'reason needed', error: 'try again', noAnswer: 'try again later' };
    const blank = { message: 'x', code: 'too_small', origin: 'string', minimum: 1 };
    expect(issueText([blank], COMMON, own)).toBe('reason needed');
    expect(issueText([{ message: 'forbidden' }], COMMON, own)).toBe('try again');
    expect(issueText([{ message: 'no_answer' }], COMMON, own)).toBe('try again later');
    expect(issueText([{ message: 'no_answer' }], COMMON, { no_answer: 'own' })).toBe('own');
  });

  it('reads the generic error for anything that is not an issue', () => {
    expect(issueText(['boom'], COMMON, { boom: 'never' })).toBe('error');
  });
});
