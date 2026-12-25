import { isGenderRefusal } from '@ab/client-core';
import type { Gender } from '@ab/catalog';
import { t } from '@ab/web-kit';

interface Sent {
  gender?: Gender | null | undefined;
}

/** A failed student save in the form's words: a man for a girl says what to do first (R-OPEN). */
export function saveErrorText(error: unknown, sent: Sent = {}): string {
  if (!isGenderRefusal(error)) return t.common.error;
  return sent.gender === 'female' ? t.genderRule.genderRefused : t.genderRule.refused;
}

/** The lessons of both files become one student's: a man's cannot move to a girl (R-OPEN). */
export const mergeErrorText = (error: unknown): string =>
  isGenderRefusal(error) ? t.genderRule.mergeRefused : t.common.error;
