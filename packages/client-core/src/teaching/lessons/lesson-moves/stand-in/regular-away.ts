import type { RegularAwayAsk } from './stand-in.types';

/** Why the teacher a lesson belongs to is not among the names: still away at its hour, or null. */
export const regularAwayLine = ({ lesson, answer, words }: RegularAwayAsk): string | null =>
  answer?.regular_on_leave === true && lesson.regular_teacher
    ? words.regularAway.replace('{name}', lesson.regular_teacher.display_name_ar)
    : null;
