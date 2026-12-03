import { z } from 'zod';
import { ApiError, apiErrorCode, UploadError } from '../../core/http';

// The words for a failed report call (docs/11 §3), shared by both apps (docs/27 E5). Each app
// injects its `t`; what a call that never reached the API says (no ApiError) stays the app's
// choice.

const issueBody = z.object({ issues: z.tuple([z.object({ message: z.string() })], z.unknown()) });

/**
 * The domain `code` of an API error, else its first validation issue (`missing_grades`,
 * `attachment_type`, …).
 */
export function reportErrorCode(error: unknown): string | null {
  return storageRefusal(error) ?? apiCode(error);
}

/** The API refuses a path whose file never arrived with this code, so both say the same words. */
const storageRefusal = (error: unknown): string | null =>
  error instanceof UploadError ? 'attachment_path' : null;

function apiCode(error: unknown): string | null {
  const body = error instanceof ApiError ? error.body : null;
  return apiErrorCode(error) ?? issueBody.safeParse(body).data?.issues[0].message ?? null;
}

/** The app's `t.reports.error`, `t.lessons.invalidTransition` and `t.common.error`. */
export interface ReportErrorText {
  errors: Record<string, string>;
  invalidTransition: string;
  generic: string;
}

/** The error's code in the app's words (read on every call), else the generic error. */
export function reportErrorWords(text: () => ReportErrorText): (error: unknown) => string {
  return (error) => {
    const { errors, invalidTransition, generic } = text();
    const words: Record<string, string> = { ...errors, invalid_transition: invalidTransition };
    return words[reportErrorCode(error) ?? ''] ?? generic;
  };
}
