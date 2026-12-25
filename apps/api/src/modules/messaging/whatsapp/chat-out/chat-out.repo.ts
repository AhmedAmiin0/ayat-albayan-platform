import type { WaLine } from '@ab/catalog';
import type { TablesInsert } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, one } from '@/common/db/errors';
import { queueMessages } from '@/modules/messaging/reminders';
import { LINE_INBOUND } from '@/modules/messaging/whatsapp/sender/window/reopen-line';

/** The reads and the one write of queueChatMessage; the write is the jobs' own enqueue. */
@Injectable()
export class ChatOutRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * The contact's address (crm_contact_address, migration 20261231000700): the guardian's own
   * number, else the contact's; never a student's own number. null = none.
   */
  async phoneOf(contactId: string): Promise<string | null> {
    const rows = maybe(await this.db.rpc('crm_contact_address', { p_contact_ids: [contactId] }));
    return rows[0]?.external_id ?? null;
  }

  /** When the person last wrote to this line's number (thread_summaries); null = never. */
  async lastInboundAt(phone: string, line: WaLine): Promise<string | null> {
    const found = maybe(
      await this.db
        .from('thread_summaries')
        .select('last_chat_inbound_at, last_notifications_inbound_at')
        .eq('phone_e164', phone)
        .maybeSingle(),
    );
    return found?.[LINE_INBOUND[line]] ?? null;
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
