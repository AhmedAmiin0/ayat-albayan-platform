import { APP_SEND_UNCONFIRMED, AWAITING_REPLY } from '@ab/shared';
import type { TablesUpdate } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { MESSAGE_SELECT, type ThreadMessageRow } from './message.mapper';
import { stampDelivered } from './delivered';
import type { RetryRow } from '@/modules/messaging/whatsapp/sender/retry-refusal';
import { HANDED_OFF, SENDING } from '@/modules/messaging/whatsapp/sender/send-plan';
import { pgError } from '@/common/db/errors';

/** Not while the sender holds the row (its claim): Meta may be sending it right now. */
const NOT_CLAIMED = `error_code.is.null,error_code.neq.${SENDING}`;

/**
 * Never a row the platform handed to WhatsApp and staff did not confirm (docs/19): its text may
 * have gone out from the app, so it is never put back to automatic sending (compare-and-set).
 */
const NOT_APP_SEND_UNCONFIRMED = `error_code.is.null,error_code.neq.${APP_SEND_UNCONFIRMED}`;

/** The row's own columns M1–M3 read, with the lesson and lead the retry refusal judges. */
const ROW_COLUMNS =
  'id, direction, status, line, number_id, error_code, attempts, media_path, template_key, dedup_key, lesson_id, lead_id, expires_at, created_by, wa_message_id, updated_at, phone_e164, origin_kind, lesson:lessons(starts_at, status), lead:leads(status, follow_up_paused, last_inbound_at, created_at)';

const heldAgain = (at: Date) =>
  ({ error_code: AWAITING_REPLY, scheduled_for: at.toISOString(), expires_at: null }) as const;

/**
 * M1–M3 (docs/12 §4): the admin's retry, «I sent it myself» and the hand-off, all compare-and-set.
 * M2/M3 also skip a row the sender claimed between the admin's read and this write.
 */
@Injectable()
export class MessagesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async get(id: string): Promise<RetryRow | null> {
    const { data, error } = await this.db.from('messages').select(ROW_COLUMNS).eq('id', id).maybeSingle();
    if (error) throw pgError(error);
    return data;
  }

  /**
   * failed → queued with a fresh attempt budget; null when it is no longer failed, or it was never
   * ours to send: a message sent outside the app or imported (created_by null, attempts 0, a wamid).
   * `restart` (a held text's retry): held again (AWAITING_REPLY, never tried as free text), its
   * 7 days from then (scheduled_for), no old deadline. Never an app_send_unconfirmed row.
   */
  async requeue(id: string, restart: Date | null = null): Promise<ThreadMessageRow | null> {
    const fresh = restart ? heldAgain(restart) : {};
    const { data, error } = await this.db
      .from('messages')
      .update({ status: 'queued', attempts: 0, next_attempt_at: null, error_code: null, error_text: null, ...fresh })
      .eq('id', id)
      .eq('status', 'failed')
      .or('attempts.gt.0,wa_message_id.is.null,created_by.not.is.null')
      .or(NOT_APP_SEND_UNCONFIRMED)
      .select(MESSAGE_SELECT)
      .maybeSingle();
    if (error) throw pgError(error);
    return data;
  }

  /**
   * Outbound queued / failed → sent_manually (R-MSG-03): the sender never sends it again. The
   * delivery side effects follow (lead last_outbound_at, report sent_at).
   */
  async markSentManually(id: string, at: Date): Promise<ThreadMessageRow | null> {
    const stamp = at.toISOString();
    const data = await this.updateUnclaimed(id, {
      status: 'sent_manually',
      sent_manually_at: stamp,
      next_attempt_at: null,
      error_code: null,
      error_text: null,
    });
    if (data)
      await stampDelivered(this.db, { leadId: data.lead_id, dedupKey: data.dedup_key, at: stamp });
    return data;
  }

  /**
   * M3: the admin opened wa.me to send it from their own WhatsApp. Held as failed «handed_off»
   * (the sender never reads failed rows) until they confirm (M2) or put it back (M1).
   */
  async handOff(id: string): Promise<ThreadMessageRow | null> {
    return await this.updateUnclaimed(id, {
      status: 'failed',
      error_code: HANDED_OFF,
      error_text: 'the admin is sending it from WhatsApp',
      next_attempt_at: null,
    });
  }

  /** An outbound queued or failed row the sender has not claimed, compare-and-set. */
  private async updateUnclaimed(
    id: string,
    patch: TablesUpdate<'messages'>,
  ): Promise<ThreadMessageRow | null> {
    const { data, error } = await this.db
      .from('messages')
      .update(patch)
      .eq('id', id)
      .eq('direction', 'outbound')
      .in('status', ['queued', 'failed'])
      .or(NOT_CLAIMED)
      .select(MESSAGE_SELECT)
      .maybeSingle();
    if (error) throw pgError(error);
    return data;
  }
}
