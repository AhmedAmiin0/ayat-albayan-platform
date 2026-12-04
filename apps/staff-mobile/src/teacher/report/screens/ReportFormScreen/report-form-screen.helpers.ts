import { ApiError } from '@ab/mobile-kit';
import { reportErrorText } from '@/teacher/report/hooks/api';

interface FormRead<T> {
  data: T | undefined;
  isFetchedAfterMount: boolean;
  isError: boolean;
}

/**
 * A saved form is shown only once this open has asked the API (or could not): each card seeds its
 * fields once, and must not seed them from an older copy than the server's draft.
 */
export const shownForm = <T>(form: FormRead<T>): T | undefined =>
  form.isFetchedAfterMount || form.isError ? form.data : undefined;

/** A form for several students titles each entry with the student's name. */
export const isTitled = (data: { entries: readonly unknown[] } | undefined): boolean =>
  (data?.entries.length ?? 0) > 1;

export const formErrorText = (error: unknown): string | undefined =>
  error instanceof ApiError ? reportErrorText(error) : undefined;
