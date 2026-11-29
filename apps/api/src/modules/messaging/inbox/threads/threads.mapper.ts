import type { Tables } from '@ab/db';
import {
  replyLine,
  sessionWindowOpen,
  threadViewSchema,
  type BodySlot,
  type ReopenChoice,
  type TemplateParamsInput,
  type TemplateView,
  type ThreadNote,
  type ThreadView,
} from '@ab/shared';
import type { WaLine } from '@ab/catalog';
import { searchDigits } from '@ab/core';
import { lineEnvs, loadEnv } from '@/config/env/env';
import { asResponse } from '@/common/http/returns';
import { orFilterTerm } from '@/common/db/or-filter';
import { windowless } from '@/modules/messaging/whatsapp';
import type { FamilyTag } from '@/modules/messaging/inbox/people/thread-people.mapper';
import { familyFields, lastExtras, lastMessageFields, tryAfterWindow } from './thread-view.fields';

export type ThreadRow = Tables<'v_threads'>;

/** The family tags (null: none), and how a closed chat reopens (ReopenRequest.usable). */
interface ThreadViewOpts {
  tag?: FamilyTag | null;
  reopenUsable?: ReopenChoice | null;
}

type ThreadViewRow = ThreadRow & ThreadNote & { last_unsupported?: boolean };

export function toThreadView(row: ThreadViewRow, now: Date, opts: ThreadViewOpts = {}): ThreadView {
  const chat = lineEnvs(loadEnv()).chat;
  return asResponse(threadViewSchema, {
    ...lastMessageFields(row),
    display_name: row.display_name,
    last_template_key: row.last_template_key,
    last_media_mime: row.last_media_mime,
    ...lastExtras(row),
    last_inbound_at: row.last_inbound_at,
    last_inbound_line: row.last_inbound_line,
    last_chat_inbound_at: row.last_chat_inbound_at,
    last_notifications_inbound_at: row.last_notifications_inbound_at,
    reply_line: shownReplyLine(row, { chatConfigured: Boolean(chat), now }),
    ...tryAfterWindow(chat, opts.reopenUsable),
    unread_count: row.unread_count ?? 0,
    lead_id: row.lead_id,
    lead_name: row.lead_name,
    lead_status: row.lead_status,
    lead_source: row.lead_source,
    guardian_id: row.guardian_id,
    guardian_name: row.guardian_name,
    guardian_tz: row.guardian_tz,
    teacher_id: row.teacher_id,
    teacher_name: row.teacher_name,
    // An Evolution Baileys chat line has no 24 h window: free text at any time (docs/19).
    session_open: messagingWindowOpen(row, now) || windowless(chat),
    ...familyFields(row.guardian_id, opts.tag),
  });
}

/**
 * Is a messaging line's 24 h window open? A message to the calls number (docs/28 §10) opens none:
 * when it is the newest inbound, only the two line windows count (they leave it out).
 */
export function messagingWindowOpen(
  row: Pick<
    ThreadRow,
    | 'last_inbound_at'
    | 'last_inbound_line'
    | 'last_chat_inbound_at'
    | 'last_notifications_inbound_at'
  >,
  now: Date,
): boolean {
  if (row.last_inbound_line !== 'calls') return sessionWindowOpen(row.last_inbound_at, now);
  return (
    sessionWindowOpen(row.last_chat_inbound_at, now) ||
    sessionWindowOpen(row.last_notifications_inbound_at, now)
  );
}

/** replyLine() over the view's two per-line windows (docs/12 §13.3 rule 2). */
export function threadReplyLine(
  row: ThreadRow,
  opts: { chatConfigured: boolean; now: Date },
): WaLine | null {
  return replyLine({
    lastChatInboundAt: row.last_chat_inbound_at,
    lastNotificationsInboundAt: row.last_notifications_inbound_at,
    ...opts,
  });
}

/**
 * The «replying from» line (13.10): the line ThreadSendService.text stamps, so null on a single
 * line (no note, as before two lines) and 'chat' when only the chat window is open but its line
 * cannot send (the reply answers 503).
 */
function shownReplyLine(row: ThreadRow, at: { chatConfigured: boolean; now: Date }): WaLine | null {
  // Chat first (2026-11-21): a notifications window never answers a staff send beside a chat line.
  const chatFirst = at.chatConfigured ? { ...row, last_notifications_inbound_at: null } : row;
  const line = threadReplyLine(chatFirst, at);
  return at.chatConfigured || line === 'chat' ? line : null;
}

/** H1 search: a phone in any format → its digits; else the display name. */
export function threadSearchFilter(term: string): string | null {
  const digits = searchDigits(term);
  if (digits) return `phone_e164.ilike.*${digits}*`;
  const safe = orFilterTerm(term);
  return safe ? `display_name.ilike.*${safe}*` : null;
}

/**
 * H4: what the admin left empty. Every {{n}} of the template is required, and the URL button's
 * suffix when its url has a {{1}} (the meeting code). Names are the TemplateParams keys.
 */
export function missingParams(template: TemplateView, params: TemplateParamsInput): string[] {
  const missing = template.params
    .map((_, i) => String(i + 1))
    .filter((k) => !params[k as BodySlot]);
  const needsButton = template.buttons.some((b) => b.type === 'url' && b.url.includes('{{1}}'));
  return needsButton && !params.button ? [...missing, 'button'] : missing;
}
