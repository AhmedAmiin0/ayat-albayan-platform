import { apiErrorCode, lessonJoinCalls, type JoinLinkSend } from '@ab/client-core';
import { ApiError, t, call } from '@ab/mobile-kit';
import { joinError } from './join-text';

const joins = lessonJoinCalls(call);

/** Admin: the family's one-lesson link, sent to the guardian on WhatsApp. */
export const sendJoinLink = (send: JoinLinkSend) => joins.sendLink(send);

/** Admin or the lesson's teacher: a fresh guest URL, nothing is sent. */
export const joinLinkUrl = (lessonId: string) => joins.linkUrl(lessonId);

const isBareForbidden = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 403 && apiErrorCode(error) === null;

/** The words for a refused send or copy: 409 template gate, 403, 404 and 503 by their `code`. */
export function linkError(error: unknown): string {
  return isBareForbidden(error) ? t.mobileClassroom.linkForbidden : joinError(error);
}
