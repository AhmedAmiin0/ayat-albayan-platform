import type { PostgrestError } from '@supabase/supabase-js';
import { uniqueViolationMentions } from '@/common/db/errors';

/**
 * create_booking's raised codes: the lesson changed (makeup_not_eligible), the package got its
 * course (course_exists, migration 20261106000501) or the teacher was booked at this time
 * (teacher_clash, migration 20261123000200) between the API's read and the write.
 */
const BOOKING_RAISED = ['makeup_not_eligible', 'course_exists', 'teacher_clash'] as const;

/**
 * Unique keys the booking can lose a race on: another admin booked the same missed lesson
 * (lessons_makeup_of_key), or guardianByPhone reads main numbers only, so a family's second
 * number can collide (guardian_phones_pkey).
 */
const UNIQUE_CONFLICTS = [
  ['lessons_makeup_of_key', 'makeup_exists'],
  ['guardian_phones_pkey', 'number_taken'],
] as const;

const raisedCode = (error: PostgrestError) =>
  error.code === 'P0001' ? BOOKING_RAISED.find((c) => error.message.includes(c)) : undefined;

/** The conflict code create_booking's error answers, or undefined for any other failure. */
export function bookingConflict(error: PostgrestError): string | undefined {
  const unique = UNIQUE_CONFLICTS.find(([key]) => uniqueViolationMentions(error, key));
  return raisedCode(error) ?? unique?.[1];
}
