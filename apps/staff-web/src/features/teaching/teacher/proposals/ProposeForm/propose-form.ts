import type { LessonProposalRequest } from '@ab/schedule';
import { wallInstant } from '@ab/time';
import type { ProposeInput } from './ProposeForm.types';

/** The picked wall time in the teacher's zone as an instant; an empty note is left out. */
export function proposeBody({ date, time, note, tz }: ProposeInput): LessonProposalRequest {
  const text = note.trim();
  const startsAt = wallInstant(date, time, tz).toISOString();
  return text ? { startsAt, note: text } : { startsAt };
}

export const formClass = (bare: boolean | undefined): string =>
  bare ? 'grid gap-3' : 'grid gap-3 rounded-md bg-sunk px-4 py-3.5';
