import type { MessageView } from '@ab/shared';
import type { ThreadPages } from '../../inbox';

// docs/44 BUG7, shared by web and mobile. The server dedups `who:phone:clientRequestId` with no
// kind and no expiry, and a replay returns the FIRST row (201) whatever the new body. The rule:
// after a send with no answer (deadline, network, 5xx) the sender owns a PINNED id for that chat;
// every send from it reuses that id until a send with it gets an ANSWER (a 2xx or a 4xx). Nothing
// is guessed from reads: the server's answer alone releases the pin.

/** A send with no answer (its bubble on mobile, the box's failed code on web). */
export const SEND_UNCONFIRMED = 'send_unconfirmed';

/** A send with the pinned id was answered with the FIRST message: the edit was not sent. */
export const SEND_REPLAYED = 'send_replayed';

/**
 * A text send's 2xx: its row, and from the API whether its request id replayed the FIRST row and
 * whether that first row IS this very request (the server decides, from the stored row).
 */
export type TextAnswer = MessageView & {
  replayed?: boolean | undefined;
  same_request?: boolean | undefined;
};

/** A correction also carries the original it corrects. */
export interface SentText {
  text: string;
  correction?: { id: string } | undefined;
}

type Answer = Pick<TextAnswer, 'body' | 'corrects_id' | 'replayed' | 'same_request'>;
type Correction = NonNullable<SentText['correction']>;

const bodyOf = (row: Answer): string => (row.body ?? '').trim();

/**
 * A correction is this send only when it corrects the same original. A new row
 * was written by this request; a replayed one is this send only when the API says it is the same
 * request (`same_request`: the same original and text, a retry after a lost answer). The prefix is
 * never rebuilt here: admins may reword it, and a stale client would guess wrong (review of #694).
 */
function correctionEchoes(row: Answer, c: Correction): boolean {
  const same = row.replayed === true ? row.same_request === true : true;
  return row.corrects_id === c.id && same;
}

/**
 * A plain text is this send when its row is new or the API knows the first row as this very text.
 * Only an answer without that word is compared by its body, which hides from a teacher a phone
 * number she typed: by the body alone her own text would read as another one, and go out twice.
 */
const textEchoes = (row: Answer, text: string): boolean =>
  row.replayed === false || row.same_request === true || bodyOf(row) === text.trim();

/**
 * A 2xx text answer carrying another message than the one sent: a replay of the first one under
 * this id (checked on EVERY 2xx: a 4xx such as 409 session_closed or 400 reply_not_in_thread is
 * decided before the dedup lookup, so an id it released may still replay).
 */
export function replayedOther(row: Answer, sent: SentText): boolean {
  const echoes = sent.correction
    ? correctionEchoes(row, sent.correction)
    : textEchoes(row, sent.text);
  return !echoes;
}

/** The provisional row with this id marked «unconfirmed» (kept on screen, never rolled back). */
export function markUnconfirmed<T extends ThreadPages>(
  data: T | undefined,
  id: string,
): T | undefined {
  if (!data) return data;
  const mark = (m: MessageView): MessageView =>
    m.id === id ? { ...m, error_code: SEND_UNCONFIRMED } : m;
  return { ...data, pages: data.pages.map((p) => ({ ...p, messages: p.messages.map(mark) })) };
}
