import type { AnswerTurn } from '@/modules/messaging/numbers/crm/ai/answer';
import type { ChatTextRow } from '@/modules/messaging/numbers/crm/ai/store';
import { maskForProvider } from './mask';

/** docs/77 §8: the provider sees at most this many of the chat's latest text messages. */
export const TURNS_MAX = 10;

/** Rows that only change another message; a button reply is the client's own text. */
const MARKERS: ReadonlySet<string> = new Set(['reaction', 'edit', 'revoke']);

const isText = (r: ChatTextRow): boolean =>
  r.media_mime === null &&
  r.template_key === null &&
  !MARKERS.has(r.marker ?? '') &&
  (r.body ?? '').trim() !== '';

const FROM = { inbound: 'client', outbound: 'academy' } as const;

/**
 * The only chat content that may leave the server: this chat's text messages, newest first in,
 * oldest first out, masked. No file, voice, template, reaction or edit marker; notes live in
 * another table and never reach here.
 */
export const outgoingTurns = (newestFirst: readonly ChatTextRow[]): AnswerTurn[] =>
  newestFirst
    .filter(isText)
    .slice(0, TURNS_MAX)
    .reverse()
    .map((r) => ({ from: FROM[r.direction], text: maskForProvider((r.body ?? '').trim()) }));
