import type { Tables } from '@ab/db';
import {
  fallbackText,
  isChatViewMime,
  renderTemplateBody,
  type MessageLesson,
  type MessageReactions,
  type MessageTemplateBlock,
  type MessageView,
  type RenderableTemplate,
} from '@ab/shared';
import { clickToChatLink } from '@ab/core';
import { isSentFilePath } from '@/common/storage/storage.paths';
import { isCrmHistoryRow } from './crm-history/crm-history-url';
import { mediaExpired } from './inbound-media/inbound-media.service';
import { SENDING } from '@/modules/messaging/whatsapp/sender/send-plan';
import { templateParams } from './wa-json';

// conversation_id (docs/77 §4) is filled by the DB and read from phase 2 on; today's reads skip it.
export type MessageRow = Omit<Tables<'messages'>, 'conversation_id'>;
/**
 * A messages row with who sent it, for every view-producing read: the teacher (teacher mode) and
 * the staff profile behind created_by (D4, migration 510 points the FK at profiles).
 */
export const MESSAGE_SELECT =
  '*, sent_by_teacher:teachers!messages_sent_by_teacher_id_fkey(display_name_ar), sender:profiles!messages_created_by_fkey(full_name), reactor:profiles!messages_our_reaction_by_fkey(full_name), hider:profiles!messages_hidden_by_fkey(full_name)' as const;
/** PostgREST filter: not a hidden row (a reaction row, 900; an edit / revoke marker, 992). */
export const NOT_A_REACTION = 'interactive_payload->>type.is.null,interactive_payload->>type.not.in.(reaction,edit,revoke)' as const;
/** A thread row: the message with its lesson, sending teacher and staff sender embedded (ThreadsQueries.messages). */
export type ThreadMessageRow = MessageRow & {
  lesson?: MessageLesson | null;
  sent_by_teacher?: { display_name_ar: string } | null;
  sender?: { full_name: string } | null;
  /** Staff behind our_reaction (migration 900) and hidden_by (migration 993). */
  reactor?: { full_name: string } | null;
  hider?: { full_name: string } | null;
};

export interface MessageViewInput {
  row: ThreadMessageRow;
  /** The registry row of row.template_key (renderable()), when there is one. */
  template: RenderableTemplate | null;
  /** Signed link of params.document (report_ready), for the wa.me fallback text. */
  documentUrl?: string | null;
  /** Signed link of row.media_path (inbound media, B2). */
  mediaUrl?: string | null;
  /** The template's header, footer and buttons (blockOf); absent / null = none. */
  block?: MessageTemplateBlock | null;
}

/**
 * Only an outbound message still waiting or failed offers the admin the wa.me fallback (R-MSG-03).
 * Not one the sender has claimed (SENDING, under its lease): Meta may be sending it right now, and
 * a hand-off then would send it twice. Once the claim resolves it is sent, queued again or failed.
 */
export function needsManualSend(row: Pick<MessageRow, 'direction' | 'status' | 'error_code'>): boolean {
  return row.direction === 'outbound' && (row.status === 'queued' || row.status === 'failed') && row.error_code !== SENDING;
}

/** The teacher who sent the row from their inbox; null for the academy or a job. */
const senderName = (row: ThreadMessageRow): string | null => row.sent_by_teacher?.display_name_ar ?? null;
/** Staff behind an outbound row (D4): the teacher's name wins, else the profile's; null for inbound. */
const staffName = (row: ThreadMessageRow): string | null =>
  row.direction === 'outbound' ? (senderName(row) ?? row.sender?.full_name ?? null) : null;

/** Queued by the platform with no staff behind it; imported history has no dedup_key (D4). */
const isAutomatic = (row: ThreadMessageRow): boolean =>
  row.direction === 'outbound' && row.created_by === null && row.dedup_key !== null;

/** wa.me cannot carry a file (D2): a sent file is retried here, never handed off. */
const fallbackLink = (row: ThreadMessageRow, text: string | undefined): string | null =>
  needsManualSend(row) && !row.media_path ? clickToChatLink(row.phone_e164, text) : null;

/** A file we can still fetch from WhatsApp (theirs, or an echo of the WhatsApp Business app): a bubble type, not expired. */
const fetchable = (row: ThreadMessageRow): boolean => isChatViewMime(row.media_mime) && !mediaExpired(row, new Date());

/** A sent row's: our stored file (out/…, either store), an echo still fetchable, or a text. */
const outboundForwardable = (row: ThreadMessageRow): boolean =>
  isSentFilePath(row.media_path) || (row.media_id ? fetchable(row) : isText(row));
const isText = (row: ThreadMessageRow): boolean => !row.media_mime && !!row.body?.trim();

/** Never a template; a file only when we hold it or can still fetch it. */
const isForwardable = (row: ThreadMessageRow): boolean => {
  if (row.template_key) return false;
  if (row.direction === 'outbound') return outboundForwardable(row);
  if (row.media_id || row.media_path) return fetchable(row);
  return isCrmHistoryRow(row) ? isChatViewMime(row.media_mime) : !!row.body?.trim();
};

/** Theirs and ours (migration 900), with the staff member behind ours. */
const reactionsOf = (row: ThreadMessageRow): MessageReactions => ({
  theirs: row.their_reaction ?? null,
  ours: row.our_reaction ?? null,
  ours_by: row.our_reaction ? (row.reactor?.full_name ?? null) : null,
});

/** An old-CRM file's body is only its storage link: never shown, the row is a file with no caption. */
const shownBody = (row: ThreadMessageRow): string | null => (isCrmHistoryRow(row) ? null : row.body);
/**
 * messages row → MessageView (R-MSG-05): a template row shows its rendered text; a queued or
 * failed outbound row carries the wa.me link with the same text pre-filled (R-MSG-03).
 */
export function toMessageView(input: MessageViewInput): MessageView {
  const { row, template } = input;
  const params = templateParams(row.template_params);
  const text = template
    ? fallbackText({ template, params, documentUrl: input.documentUrl ?? null })
    : (shownBody(row) ?? undefined);
  return {
    id: row.id,
    direction: row.direction,
    status: row.status,
    phone_e164: row.phone_e164,
    lead_id: row.lead_id,
    guardian_id: row.guardian_id,
    lesson_id: row.lesson_id,
    template_key: row.template_key,
    template_params: row.template_params === null ? null : params,
    template: input.block ?? null,
    body: shownBody(row) ?? (template ? renderTemplateBody(template.body_ar, params) : null),
    media_mime: row.media_mime,
    media_url: input.mediaUrl ?? null,
    media_name: row.media_name,
    reply_to_wa_id: row.reply_to_wa_id,
    reply_to_message_id: row.reply_to_message_id,
    reply_to: null,
    replyable: row.wa_message_id !== null,
    forwardable: isForwardable(row),
    forwarded: row.forwarded_from_id !== null,
    reactions: reactionsOf(row),
    interactive_payload: row.interactive_payload,
    error_code: row.error_code,
    error_text: row.error_text,
    attempts: row.attempts,
    next_attempt_at: row.next_attempt_at,
    scheduled_for: row.scheduled_for,
    sent_at: row.sent_at,
    delivered_at: row.delivered_at,
    read_at: row.read_at,
    sent_manually_at: row.sent_manually_at,
    app_send_until: row.app_send_until,
    sent_by_teacher_name: senderName(row),
    sender_name: staffName(row),
    automatic: isAutomatic(row),
    created_at: row.created_at,
    click_to_chat: fallbackLink(row, text),
    lesson: row.lesson ?? null,
    line: row.line,
  };
}
