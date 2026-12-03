import { apiErrorCode } from '@ab/client-core';
import { t } from '@ab/web-kit';

const ERRORS: Partial<Record<string, string>> = { lesson_started: t.teacherBoard.lessonStarted };

/** A refused confirm or cancel: 409 lesson_started says so, anything else offers a retry. */
export const teacherActionError = (error: unknown): string =>
  ERRORS[apiErrorCode(error) ?? ''] ?? t.teacherBoard.actionFailed;
