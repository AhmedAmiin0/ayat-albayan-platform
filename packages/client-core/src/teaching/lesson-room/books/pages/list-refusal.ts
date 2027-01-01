import { apiErrorCode } from '../../../../core/http';

/** The lesson's list is its teacher's alone: an admin who only visits the lesson is refused it. */
export const listRefused = (error: unknown): boolean =>
  apiErrorCode(error) === 'not_lesson_teacher';

/** A list's `enabled`: read while `on`, and never again after that refusal, which stays true. */
export const askedWhile =
  (on: boolean) =>
  (query: { state: { error: Error | null } }): boolean =>
    on && !listRefused(query.state.error);
