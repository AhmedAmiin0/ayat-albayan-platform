import { AWAITING_REPLY } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import type { LineInbounds } from './last-line.types';

/** The reads that decide which number a closed chat reopens from and answers on. */
@Injectable()
export class ReopenLineRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Each phone's newest inbound per messaging line (thread_summaries); none: absent. */
  async inbounds(phones: readonly string[]): Promise<Map<string, LineInbounds>> {
    if (phones.length === 0) return new Map();
    const { data, error } = await this.db
      .from('thread_summaries')
      .select('phone_e164, last_chat_inbound_at, last_notifications_inbound_at')
      .in('phone_e164', [...phones]);
    if (error) throw pgError(error);
    return new Map(data.map(({ phone_e164, ...lines }) => [phone_e164, lines]));
  }

  /** A teacher's text of this phone is held for the family's reply (released on chat only). */
  async teacherWaiting(phone: string): Promise<boolean> {
    const { data, error } = await this.db
      .from('messages')
      .select('id')
      .eq('phone_e164', phone)
      .eq('direction', 'outbound')
      .eq('status', 'queued')
      .eq('error_code', AWAITING_REPLY)
      .not('sent_by_teacher_id', 'is', null)
      .limit(1);
    if (error) throw pgError(error);
    return data.length > 0;
  }
}
