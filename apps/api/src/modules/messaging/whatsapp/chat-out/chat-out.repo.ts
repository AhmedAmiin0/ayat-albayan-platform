import type { TablesInsert } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, one } from '@/common/db/errors';
import { queueMessages } from '@/modules/messaging/reminders';

/** The reads and the one write of queueChatMessage; the write is the jobs' own enqueue. */
@Injectable()
export class ChatOutRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The contact's first WhatsApp phone; null = none. */
  async phoneOf(contactId: string): Promise<string | null> {
    const found = maybe(
      await this.db
        .from('contact_identities')
        .select('external_id')
        .eq('contact_id', contactId)
        .eq('channel', 'whatsapp')
        .order('created_at')
        .limit(1)
        .maybeSingle(),
    );
    return found?.external_id ?? null;
  }

  /** When the person last wrote (thread_summaries); null = never. */
  async lastInboundAt(phone: string): Promise<string | null> {
    const found = maybe(
      await this.db
        .from('thread_summaries')
        .select('last_inbound_at')
        .eq('phone_e164', phone)
        .maybeSingle(),
    );
    return found?.last_inbound_at ?? null;
  }

  /** 1 = written; 0 = the dedup key was taken (by an earlier call or a racing one). */
  queue(row: TablesInsert<'messages'>): Promise<number> {
    return queueMessages(this.db, [row]);
  }

  /** The row that holds the dedup key. */
  async idOf(dedupKey: string): Promise<string> {
    const row = one(
      await this.db.from('messages').select('id').eq('dedup_key', dedupKey).maybeSingle(),
    );
    return row.id;
  }
}
