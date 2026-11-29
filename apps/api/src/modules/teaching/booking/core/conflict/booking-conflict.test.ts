import type { PostgrestError } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { bookingConflict } from './booking-conflict';

const pg = (code: string, message: string): PostgrestError =>
  ({ code, message, details: '', hint: '', name: 'PostgrestError' }) as PostgrestError;

describe('bookingConflict (R-SCH-10)', () => {
  it.each([
    ['makeup_not_eligible', 'makeup_not_eligible'],
    ['course_exists for package', 'course_exists'],
    ['teacher_clash', 'teacher_clash'],
  ])('answers a raised %s as its code', (message, code) => {
    expect(bookingConflict(pg('P0001', message))).toBe(code);
  });

  it('ignores a raised text that is not a booking code', () => {
    expect(bookingConflict(pg('P0001', 'something_else'))).toBeUndefined();
  });

  it('ignores a booking code that was not raised (other SQLSTATE)', () => {
    expect(bookingConflict(pg('XX000', 'teacher_clash'))).toBeUndefined();
  });

  it.each([
    ['duplicate key "lessons_makeup_of_key"', 'makeup_exists'],
    ['duplicate key "guardian_phones_pkey"', 'number_taken'],
  ])('answers the unique key in %s', (message, code) => {
    expect(bookingConflict(pg('23505', message))).toBe(code);
  });

  it('ignores another unique key and a non-unique error naming the key', () => {
    expect(bookingConflict(pg('23505', 'duplicate key "other_key"'))).toBeUndefined();
    expect(bookingConflict(pg('23503', 'lessons_makeup_of_key'))).toBeUndefined();
  });
});
