import { CLASSROOM_ERRORS } from '@ab/schedule';
import { z } from 'zod';
import { errorCode } from '@ab/web-kit/lib/http/error-code';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { MediaDevice } from '@ab/web-kit/classroom/room/components/room-types';

const KNOWN: ReadonlySet<string> = new Set<string>([...CLASSROOM_ERRORS, 'forbidden', 'duplicate']);
const TEXT: Readonly<Record<string, string>> = t.classroom.error;

/** `classroom.error.<code>` for an API error code, else `unknown`. */
export function classroomErrorKey(code: string | null): string {
  return code !== null && KNOWN.has(code) && Object.hasOwn(TEXT, code) ? code : 'unknown';
}

/** The words for a failed join / send-link call. */
export function classroomErrorText(error: unknown): string {
  return TEXT[classroomErrorKey(errorCode(error))] ?? t.classroom.error.unknown;
}

/** A browser media error: a DOMException whose `name` says what failed. */
const namedError = z.object({ name: z.string() });

const nameOf = (e: unknown): string => namedError.safeParse(e).data?.name ?? '';

const MISSING_DEVICE = new Set(['NotFoundError', 'OverconstrainedError', 'DevicesetNotFoundError']);
const DENIED = new Set(['NotAllowedError', 'SecurityError', 'PermissionDeniedError']);

const deniedText = (device: MediaDevice): string =>
  device === 'mic' ? t.classroom.error.mic_denied : t.classroom.error.cam_denied;

/**
 * Permission denied / no device, worded for the device that failed (getUserMedia and screen share).
 */
export function mediaErrorText(device: MediaDevice | 'share', error: unknown): string {
  const name = nameOf(error);
  if (MISSING_DEVICE.has(name)) return t.classroom.error.device_missing;
  if (device === 'share') return t.classroom.error.share_failed;
  return DENIED.has(name) ? deniedText(device) : t.classroom.error.device_missing;
}

/** The `opens_at` of a 403 join_not_open_yet, if the body carries one. */
export function opensAtOf(error: unknown): string | null {
  const body = (error as { body?: { opens_at?: unknown } | null }).body;
  return typeof body?.opens_at === 'string' ? body.opens_at : null;
}
