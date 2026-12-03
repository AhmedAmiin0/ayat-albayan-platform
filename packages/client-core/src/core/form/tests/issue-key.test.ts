import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import { issueKey } from '..';

function zodIssue(schema: z.ZodType, value: unknown) {
  const parsed = schema.safeParse(value);
  return parsed.success ? null : parsed.error.issues[0];
}

describe('issueKey', () => {
  it.each([
    ['invalid_time', 'invalidTime'],
    ['invalid_time_zone', 'invalidTimeZone'],
    ['end_before_start', 'endBeforeStart'],
    ['empty', 'phoneInvalidLength'],
    ['not_a_number', 'phoneNotANumber'],
    ['invalid_length', 'phoneInvalidLength'],
    ['missing_country_code', 'phoneMissingCountryCode'],
    ['bad_response', 'savedUnread'],
    ['no_answer', 'noAnswer'],
    ['error', 'error'],
  ])('the message %s reads %s', (message, key) => {
    expect(issueKey({ message, code: 'custom' })).toBe(key);
  });

  it('a missing value is required', () => {
    expect(issueKey(zodIssue(z.object({ a: z.string() }), {}))).toBe('required');
  });

  it('a string under a minimum of 1 is required, under 2 is invalid', () => {
    expect(issueKey(zodIssue(z.string().min(1), ''))).toBe('required');
    expect(issueKey(zodIssue(z.string().min(2), 'a'))).toBe('invalidValue');
    expect(issueKey(zodIssue(z.array(z.string()).min(1), []))).toBe('invalidValue');
  });

  it('a server issue keeps its limits', () => {
    expect(issueKey({ message: 'x', code: 'too_small', origin: 'string', minimum: 1 })).toBe(
      'required',
    );
  });

  it('any other zod code is invalid', () => {
    expect(issueKey(zodIssue(z.email(), 'nope'))).toBe('invalidValue');
    expect(issueKey({ message: 'x', code: 'some_future_code' })).toBe('invalidValue');
  });

  it('an issue without a code, or no issue at all, is a plain error', () => {
    expect(issueKey({ message: 'x' })).toBe('error');
    expect(issueKey('x')).toBe('error');
    expect(issueKey(null)).toBe('error');
  });
});
