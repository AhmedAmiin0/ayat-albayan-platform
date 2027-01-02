import {
  baseMime,
  isMarkerType,
  lenientLabel,
  parseOrNull,
  quickReplyIntent,
  renewalAnswer,
} from '@ab/shared';
import { z } from 'zod';
import type { Answer } from '@/modules/finance/stripe/renewals/renewals.types';
import { isAboutLesson, isReceiptFile } from './family-messages';
import type { FamilyMessage } from './store.types';

/** WhatsApp takes a plain text for 24 hours after the family's own message. */
const WINDOW_MS = 24 * 3_600_000;

interface Asked {
  /** When the row last changed: what came before it answers something else. */
  since: string;
  now: Date;
}

const payloadSchema = z.looseObject({ type: lenientLabel });

const isMarker = (m: FamilyMessage): boolean =>
  isMarkerType(parseOrNull(payloadSchema, m.interactive_payload)?.type);

const isRecent = (m: FamilyMessage, { since, now }: Asked): boolean =>
  Date.parse(m.created_at) > Date.parse(since) &&
  now.getTime() - Date.parse(m.created_at) <= WINDOW_MS;

const textOf = (m: FamilyMessage): string => (m.media_mime === null ? (m.body ?? '').trim() : '');

const isVoice = (m: FamilyMessage): boolean => baseMime(m.media_mime).startsWith('audio/');

type Kind = Exclude<Answer['kind'], 'text'>;

/** What a person must see goes first, whatever came last; a voice note after any text. */
const BEFORE_TEXT: readonly (readonly [Kind, (m: FamilyMessage) => boolean])[] = [
  ['stop', (m) => quickReplyIntent(textOf(m)) === 'stop'],
  ['file', isReceiptFile],
  ['paid', (m) => renewalAnswer(textOf(m)) === 'paid'],
  ['no', (m) => renewalAnswer(textOf(m)) === 'no'],
];

function textAnswer(rows: readonly FamilyMessage[]): Answer | null {
  const last = rows.findLast((m) => textOf(m) !== '');
  if (!last) return null;
  const line = last.line === 'chat' ? 'chat' : 'notifications';
  return { kind: 'text', phone: last.phone_e164, line, at: last.created_at };
}

/** What the family said since the row last changed; `rows` are its messages, oldest first. */
export function answerOf(rows: readonly FamilyMessage[], asked: Asked): Answer | null {
  const said = rows
    .filter((m) => m.direction === 'inbound' && m.line !== 'calls' && isRecent(m, asked))
    .filter((m) => !isMarker(m) && !isAboutLesson(m, rows));
  const kind = BEFORE_TEXT.find(([, is]) => said.some(is))?.[0];
  if (kind) return { kind };
  return textAnswer(said) ?? (said.some(isVoice) ? { kind: 'voice' } : null);
}
