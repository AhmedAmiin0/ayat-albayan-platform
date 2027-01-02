import { CLASSROOM_ERRORS } from '@ab/schedule';
import { apiErrorCode } from '@ab/client-core';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { faultName } from '@ab/web-kit/classroom/room/device-trouble/media-fault';

const KNOWN: ReadonlySet<string> = new Set<string>([...CLASSROOM_ERRORS, 'forbidden', 'duplicate']);
const TEXT: Readonly<Record<string, string>> = t.classroom.error;

/** `classroom.error.<code>` for an API error code, else `unknown`. */
export function classroomErrorKey(code: string | null): string {
  return code !== null && KNOWN.has(code) && code in TEXT ? code : 'unknown';
}

/** The words for a failed join / send-link call. */
export function classroomErrorText(error: unknown): string {
  return TEXT[classroomErrorKey(apiErrorCode(error))] ?? t.classroom.error.unknown;
}

const NO_SCREEN: ReadonlySet<string> = new Set(['NotFoundError', 'OverconstrainedError']);

/** The words for a screen or board that could not be shared. */
export const shareErrorText = (error: unknown): string =>
  NO_SCREEN.has(faultName(error))
    ? t.classroom.error.device_missing
    : t.classroom.error.share_failed;

/** The `opens_at` of a 403 join_not_open_yet, if the body carries one. */
export function opensAtOf(error: unknown): string | null {
  const body = (error as { body?: { opens_at?: unknown } | null }).body;
  return typeof body?.opens_at === 'string' ? body.opens_at : null;
}
