import { QUOTE_BODY_MAX, UNAVAILABLE_QUOTE, type MessageQuote, type MessageView } from '@ab/shared';
import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { httpError } from '@/common/http/errors';
import { looksCrmHistory } from '@/common/infra/crm-history/crm-history-link';

/** A quoted row as read here: what the bubble shows, and who of staff sent it. */
export interface QuotedRow {
  id: string;
  direction: MessageQuote['direction'];
  body: string | null;
  media_mime: string | null;
  template_key: string | null;
  /** Deleted for everyone (migration 992): the quote shows nothing of it. */
  deleted_at?: string | null;
  /** Hidden rows (migration 993) are quoted with neither text nor file. */
  hidden_at?: string | null;
  sender?: { full_name: string } | null;
}

/**
 * The reply fields of our outbound row: our id of the quoted message and its wamid (Meta's
 * context).
 */
export interface ReplyFields {
  reply_to_message_id: string;
  /**
   * null: the reply leaves from another number than the quoted message (that number never issued
   * the wamid).
   */
  reply_to_wa_id: string | null;
}

/** The number a send leaves from (sendLine): a line (legacy) and/or a number (module mode). */
export type SendFrom = { line?: string | null; number_id?: string | null };

/**
 * Meta's context only names a wamid of the sending number: a known, different line or number drops
 * it.
 */
export function sameNumber(quoted: SendFrom, from: SendFrom): boolean {
  if (from.number_id && quoted.number_id) return from.number_id === quoted.number_id;
  return !(from.line && quoted.line && from.line !== quoted.line);
}

const QUOTE_SELECT =
  'id, direction, body, media_mime, template_key, deleted_at, hidden_at, sender:profiles!messages_created_by_fkey(full_name)' as const;

/**
 * A template's text is never quoted (a signed link could be in it): the bubble names it a template.
 * Nor an old-CRM file's body (only its storage link): the quote names the media.
 */
export function quoteOf(row: QuotedRow): MessageQuote {
  const gone = goneFromQuotes(row);
  const hidden = gone || row.template_key || looksCrmHistory(row);
  return {
    id: row.id,
    direction: row.direction,
    body: hidden ? null : (row.body?.slice(0, QUOTE_BODY_MAX) ?? null),
    media_mime: gone ? null : row.media_mime,
    template_key: row.template_key,
    sender_name: row.direction === 'outbound' ? (row.sender?.full_name ?? null) : null,
  };
}

/** Deleted for everyone, or hidden from the platform: the quote shows nothing of it. */
const goneFromQuotes = (row: QuotedRow): boolean =>
  Boolean(row.deleted_at) || Boolean(row.hidden_at);

/** A reply to a wamid we never stored gets the unavailable marker. */
export function withQuotes(
  views: readonly MessageView[],
  quotes: ReadonlyMap<string, MessageQuote>,
): MessageView[] {
  return views.map((v) => {
    if (v.hidden || !(v.reply_to_message_id || v.reply_to_wa_id)) return v;
    const quote = v.reply_to_message_id ? quotes.get(v.reply_to_message_id) : undefined;
    return { ...v, reply_to: quote ?? UNAVAILABLE_QUOTE };
  });
}

/** A reply quotes a message of the same chat that WhatsApp knows (a wamid). */
@Injectable()
export class ThreadQuotes {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** 400 reply_not_in_thread for another chat's message, an unknown id or one without a wamid. */
  async target(phone: string, messageId: string, from: SendFrom = {}): Promise<ReplyFields> {
    const { data, error } = await this.db
      .from('messages')
      .select('id, wa_message_id, line, number_id')
      .eq('id', messageId)
      .eq('phone_e164', phone)
      .maybeSingle();
    if (error) throw new Error(`reply target read failed: ${error.message}`);
    if (!data?.wa_message_id) throw httpError(HttpStatus.BAD_REQUEST, 'reply_not_in_thread');
    // The bubble still quotes it; WhatsApp gets no context it would refuse or drop.
    return {
      reply_to_message_id: data.id,
      reply_to_wa_id: sameNumber(data, from) ? data.wa_message_id : null,
    };
  }

  /**
   * The page's views with their quotes; no read at all when nothing on the page answers anything.
   * `shown`: may this caller read the quoted row? One she may not is unavailable.
   */
  async attach(
    views: readonly MessageView[],
    phone: string,
    shown: (row: QuotedRow) => boolean = () => true,
  ): Promise<MessageView[]> {
    const ids = [
      ...new Set(views.flatMap((v) => (v.reply_to_message_id ? [v.reply_to_message_id] : []))),
    ];
    if (ids.length === 0) return withQuotes(views, new Map());
    const { data, error } = await this.db
      .from('messages')
      .select(QUOTE_SELECT)
      .in('id', ids)
      .eq('phone_e164', phone);
    if (error) throw new Error(`quoted messages read failed: ${error.message}`);
    const rows = (data ?? []).filter(shown);
    return withQuotes(views, new Map(rows.map((r) => [r.id, quoteOf(r)])));
  }
}
