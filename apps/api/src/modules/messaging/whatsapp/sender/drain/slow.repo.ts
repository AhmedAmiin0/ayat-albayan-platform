import { onMessagingLine } from '@ab/catalog';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import { allowedRecipients, loadEnv } from '@/config/env/env';
import {
  DUE_COLUMNS,
  NOT_APP_SENT,
  type DueMessage,
} from '@/modules/messaging/whatsapp/sender/sender.due';

/** Rows a slow pass sends at most (docs/77: a campaign never delays anybody). */
export const SLOW_BATCH = 5;

/** The slow lane's reads (messages_slow_due_idx, migration 20261231000200). */
@Injectable()
export class SlowRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** WA_ALLOWED_RECIPIENTS, read per call, as SenderRepo: rows to other phones are never read. */
  private get allowed(): readonly string[] | null {
    return allowedRecipients(loadEnv());
  }

  private queued(columns: string, now: Date) {
    const at = now.toISOString();
    const query = this.db
      .from('messages')
      .select(columns)
      .eq('status', 'queued')
      .eq('send_lane', 'slow')
      .eq('direction', 'outbound')
      .or(`scheduled_for.is.null,scheduled_for.lte.${at}`)
      .or(`next_attempt_at.is.null,next_attempt_at.lte.${at}`);
    const allowed = this.allowed;
    return allowed ? query.in('phone_e164', [...allowed]) : query;
  }

  /** The idle tick's one indexed read: is any slow row due now? */
  async waiting(now: Date): Promise<boolean> {
    const { data, error } = await this.queued('id', now).limit(1);
    if (error) throw pgError(error);
    return data.length > 0;
  }

  /** Up to SLOW_BATCH due slow rows, oldest first: a text or an approved template only. */
  async due(input: { keys: readonly string[]; now: Date }): Promise<DueMessage[]> {
    const approved = input.keys.length ? `,template_key.in.(${input.keys.join(',')})` : '';
    const { data, error } = await this.queued(DUE_COLUMNS, input.now)
      .or(`template_key.is.null${approved}`)
      .or(NOT_APP_SENT)
      .or('line.is.null,line.neq.calls')
      .order('scheduled_for', { ascending: true, nullsFirst: true })
      .order('created_at')
      .limit(SLOW_BATCH)
      .overrideTypes<DueMessage[], { merge: false }>();
    if (error) throw pgError(error);
    return data.filter(onMessagingLine);
  }
}
