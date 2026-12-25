import { genderRefusalWord, isGenderRefusal } from '@ab/client-core';
import type { Gender } from '@ab/catalog';
import { t } from '@ab/web-kit';

interface Sent {
  gender?: Gender | null | undefined;
}

/** A failed student save in the form's words: a man for a girl says what to do first (R-OPEN). */
export function saveErrorText(error: unknown, sent: Sent = {}): string {
  if (!isGenderRefusal(error)) return t.common.error;
  return t.genderRule[sent.gender === 'female' ? genderRefusalWord(error) : 'refused'];
}

/** The lessons of both files become one student's: a man's cannot move to a girl (R-OPEN). */
export const mergeErrorText = (error: unknown): string =>
  isGenderRefusal(error) ? t.genderRule.mergeRefused : t.common.error;

/** Create + merge (R-STU-03): the new file was added before the merge was refused, and stays. */
export const createdMergeErrorText = (error: unknown, name: string): string =>
  isGenderRefusal(error)
    ? t.genderRule.createdNotMerged.replace('{name}', name.trim())
    : t.common.error;
