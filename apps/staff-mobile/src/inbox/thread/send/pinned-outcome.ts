import { replayedOther, type SentText, type TextAnswer } from '@ab/client-core';
import { getComposerText, setComposerText } from '@/inbox/composer/draft-store';
import { unanswered } from './after-send';
import { carried, type SendInput } from './outgoing';
import { PINS, type PinKind } from './pinned-send';

/** A send of the chat with its pin kind (none: templates, resend, new chat) and generation. */
interface PinnedSend {
  phone: string;
  id: string;
  /** What this send carried (the text, or a template's preview). */
  body: string;
  /** What the box gets back: the body, or the whole reply this send began. */
  restore: string;
  /** A correction: its original (the API says whether a replay is this request). */
  correction: SentText['correction'];
  pin?: PinKind | undefined;
  /** The pin store's generation when the send started (a sign-out since: nothing is written). */
  generation: number;
}

const storeOf = (s: PinnedSend) => (s.pin ? PINS[s.pin] : undefined);

/** The box's text comes back (unless she typed another since), never after a sign-out. */
function restoreBox(s: PinnedSend): void {
  const live = PINS.box.generation() === s.generation;
  if (s.pin === 'box' && live) setComposerText(s.phone, getComposerText(s.phone) || s.restore);
}

/**
 * A 2xx (hook-level onSuccess: it runs after the screen closed too). The pin is released. An
 * answer with another body is the FIRST message replayed under this id (docs/44 M1): the note
 * shows and the box gets the edit back; its next send has a fresh id. Checked on EVERY 2xx: a 4xx
 * (session_closed, reply_not_in_thread) is decided before the dedup lookup, so an id it released
 * and a same-text resend reused may still replay the first message.
 */
export function settlePinned(s: PinnedSend, row: TextAnswer): void {
  const store = storeOf(s);
  if (!store) return;
  const lost = replayedOther(row, { text: s.body, correction: s.correction });
  store.release(s.phone, s.id, s.generation);
  if (lost && store.generation() === s.generation) store.setReplayed(s.phone, true);
  if (lost) restoreBox(s);
}

/**
 * A failed send (hook-level onError). No answer pins the id, whether or not its bubble is still in
 * the cache; a 4xx (the server refused it, nothing landed) releases it. The box's text comes back.
 */
export function failPinned(s: PinnedSend, error: unknown): void {
  const store = storeOf(s);
  if (!store) return;
  const keep = unanswered(error) ? 'pin' : 'release';
  store[keep](s.phone, s.id, s.generation);
  restoreBox(s);
}

/** A correction's original (replayedOther trusts the API's `same_request` for a replay). */
const correctionOf = (out: SendInput['out']): SentText['correction'] =>
  out.kind === 'text' && out.correctsId ? { id: out.correctsId } : undefined;

/** A send of useSendMessage as the pin rule sees it. */
export const pinnedOf = (phone: string, input: SendInput, generation: number): PinnedSend => ({
  phone,
  id: input.id,
  body: carried(input.out),
  restore: input.whole ?? carried(input.out),
  correction: correctionOf(input.out),
  pin: input.pin,
  generation,
});

/** The generation a send of this kind starts in. */
export const pinGeneration = (pin: PinKind | undefined): number => PINS[pin ?? 'box'].generation();
