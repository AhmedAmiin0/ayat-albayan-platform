import { AWAITING_REPLY } from '@ab/shared';
import { activeNumberId } from '@/common/configuration/integrations/numbers-overlay';
import { lineEnvs, loadEnv } from '@/config/env/env';
import { onGraph, windowless } from '@/modules/messaging/whatsapp';
import type { LineAt, SendFromLine } from './send-line.types';
import { pinnedLine } from './teacher-line';
import type { SendLineCode } from './send-line';
import { pickOwnNumber, pickStaffSend, type SendPick } from './send-number';
import type { ThreadRow } from '@/modules/messaging/inbox/threads/threads.mapper';
import type { TeacherScope } from '@/modules/messaging/inbox/teacher-threads/teacher-scope';
import { httpError } from '@/common/http/errors';

/**
 * The chat line runs on a Graph driver, meta or kapso (legacy: WA_CHAT_*; module mode: its default
 * number). A crm chat line keeps 409 (its composer offers templates only after the window).
 */
const chatOnGraph = (): boolean => onGraph(lineEnvs(loadEnv()).chat);

/**
 * The chat line is an Evolution Baileys number (docs/19 «Evolution driver»): WhatsApp Web has no
 * 24 h window, so a closed window never refuses or holds a send there.
 */
const chatWindowless = (): boolean => windowless(lineEnvs(loadEnv()).chat);

/** The chat line, stamped with its default number in module mode, sent as is (no hold). */
function freeChat(): SendFromLine {
  const numberId = activeNumberId('chat');
  return { line: 'chat', ...(numberId ? { number_id: numberId } : {}) };
}

/** A closed window of a thread that exists, on a windowless chat line: it goes as free text. */
const goesFree = (thread: ThreadRow | null, code: SendLineCode): boolean =>
  thread !== null && code === 'session_closed' && chatWindowless();

/** The number last written to, or the message's own when the send is about one. */
const pickLine = (thread: ThreadRow | null, { about, ...at }: LineAt): Promise<SendPick> =>
  about ? pickOwnNumber({ thread, ...at }, about) : pickStaffSend({ thread, ...at });

const lineError = (code: SendLineCode) =>
  code === 'line_not_configured' ? httpError(503, 'line_not_configured') : httpError(409, 'session_closed');

/**
 * pickSend as the inbox answers it: 409 session_closed (no thread too), 503 line_not_configured.
 * Legacy: pickSendLine's { line? }; module mode (docs/23c decision 6): { number_id, line } from
 * the reply windows, which `windows` reads (module mode only).
 * About a message whose own number is closed: the usual number, which the caller's wamid check
 * (sameNumber) then refuses by name.
 */
export async function sendLine(thread: ThreadRow | null, at: LineAt): Promise<SendFromLine> {
  const own = await pickLine(thread, at);
  const closed = at.about !== undefined && 'code' in own;
  const picked = closed ? await pickLine(thread, { ...at, about: undefined }) : own;
  if (!('code' in picked)) return picked;
  if (goesFree(thread, picked.code)) return freeChat();
  throw lineError(picked.code);
}

/**
 * A free text's line («not sent after 24h»): sendLine, except that with every window closed on
 * a meta or kapso chat line (chatOnGraph) the row is queued from the chat line (its default
 * number in module mode, as the claim stamps it) marked AWAITING_REPLY: the sender
 * sends the reopen template first and holds the text until the family answers
 * (whatsapp/sender/window). Never sent as free text. Kapso's conversation PATCH is gone:
 * it never reopened WhatsApp's window. No thread (a number that never wrote) or crm: 409.
 */
export async function textLine(thread: ThreadRow | null, at: LineAt): Promise<SendFromLine> {
  const picked = await pickLine(thread, at);
  if (!('code' in picked)) return picked;
  if (goesFree(thread, picked.code)) return freeChat();
  if (picked.code !== 'session_closed' || !chatOnGraph()) throw lineError(picked.code);
  const numberId = activeNumberId('chat');
  return { line: 'chat', ...(numberId ? { number_id: numberId } : {}), error_code: AWAITING_REPLY };
}

interface ChatLineAt extends LineAt {
  /** The sending teacher (docs/71 Part 2): the admin's chosen number; null or absent: staff. */
  teacher?: TeacherScope | null;
}

/**
 * The line of every staff send from a chat («do the same as the messages»): a
 * text, a reply, a payment link typed into the box, a file or receipt, a sticker, a GIF and a
 * forward all leave as a text does: textLine (held behind the reopen template after the
 * window). A teacher's leave from teacher_chat_number_id when it can send (pinnedLine): held
 * there only when it is the chat line's default number, the one the reopen template leaves from.
 * Templates and automatic notifications never come here.
 */
export async function chatLine(thread: ThreadRow | null, at: ChatLineAt): Promise<SendFromLine> {
  const pinned = (await at.teacher?.chatNumber?.()) ?? null;
  const from = pinned ? await pinnedLine(thread, { ...at, pinned }) : null;
  return from ?? textLine(thread, at);
}
