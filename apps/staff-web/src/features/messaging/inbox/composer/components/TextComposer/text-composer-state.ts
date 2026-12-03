import { CORRECTION_PREFIX_ROOM, WA_TEXT_MAX } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { TextComposerBox } from './TextComposer.types';
import { keepsFailed, type Draft } from '@/features/messaging/inbox/composer/lib/draft-store';
import {
  sendErrorCodeText,
  sendErrorText,
} from '@/features/messaging/inbox/composer/lib/send-error';

/** A correction leaves room for the API's correction prefix: the same limit as threadTextSchema. */
export function isTooLong(text: string, correcting: boolean): boolean {
  return text.length > WA_TEXT_MAX - (correcting ? CORRECTION_PREFIX_ROOM : 0);
}

interface FailedInput {
  failed: Draft['failed'];
  text: string;
  pending: boolean;
}

/**
 * The failure's line follows the draft (a box mounted since the send still says why). Not a
 * stored session_closed: this box mounts only where a text goes (ComposerPhone), and the
 * closed-window notice replaces it where none can.
 */
export function failedLine({ failed, text, pending }: FailedInput): string | null {
  const stored = failed?.code === 'session_closed' ? null : failed;
  return !pending && keepsFailed(stored, text) ? sendErrorCodeText(stored.code) : null;
}

interface SendState {
  isError: boolean;
  error: unknown;
}

/** This box's own failed send, once it is no longer pending. */
export function localError(send: SendState, pending: boolean): string | null {
  return send.isError && !pending ? sendErrorText(send.error) : null;
}

interface ErrorInput {
  tooLong: boolean;
  failed: string | null;
  local: string | null;
}

export function composerError({ tooLong, failed, local }: ErrorInput): string | null {
  return tooLong ? t.inbox.composer.tooLong : (failed ?? local);
}

interface BoxInput {
  error: string | null;
  errorId: string;
  desktop: boolean;
}

/** Desktop says Enter sends; a phone's Enter is a new line. */
export function boxAttrs({ error, errorId, desktop }: BoxInput): TextComposerBox {
  const invalid = error ? true : undefined;
  return {
    'aria-invalid': invalid,
    'aria-describedby': invalid && errorId,
    placeholder: desktop ? t.inbox.composer.placeholderDesktop : t.inbox.composer.placeholder,
  };
}
