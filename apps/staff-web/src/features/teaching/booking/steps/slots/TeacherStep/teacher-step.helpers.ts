import { mayPreselect } from '@ab/client-core';
import type { BookingTeacherOption } from '@ab/schedule';
import type { BookingDraft } from '@/features/teaching/booking/draft/draft';
import type { BookHint } from '@/features/teaching/booking/hint';

/** Continuing on the previous days: a person chose this teacher a moment ago. */
const isChosen = (hint: BookHint): boolean => (hint.picks?.length ?? 0) > 0;

/** The suggested teacher to pick beforehand; a man for a girl only when a person chose him. */
export const hintedOption = (
  options: readonly BookingTeacherOption[] | undefined,
  hint: BookHint | null,
): BookingTeacherOption | undefined =>
  options?.find(
    (option) =>
      option.id === hint?.teacherId &&
      option.has_availability &&
      (isChosen(hint) || mayPreselect(option)),
  );

/** The page's own hint, else the teacher of the missed lesson a makeup replaces. */
export const hintOf = (
  { missed }: Pick<BookingDraft, 'missed'>,
  asked: BookHint | null,
): BookHint | null => asked ?? (missed && { teacherId: missed.teacherId, startsAt: null });

/** A new trial date still stands on the teacher of the last trial. */
export const isLastTrials = (
  { trialDate, teacher }: Pick<BookingDraft, 'trialDate' | 'teacher'>,
  asked: BookHint | null,
): boolean => Boolean(trialDate && asked && teacher?.id === asked.teacherId);
