import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import type { CrmClaimPair, CrmTurnRow } from './store.types';

/** The auto-assign batch: unassigned open or pending chats (conversations_status_assignee_idx). */
const BATCH = 50;

/** The two inbox jobs' reads and writes (migration 20261224000140). */
@Injectable()
export class CrmInboxJobsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Due snoozes back to open, each with its deduped status event; the woken ids. */
  async wake(now: string): Promise<string[]> {
    return rows(await this.db.rpc('crm_inbox_wake_tell', { p_now: now }));
  }

  async turns(): Promise<CrmTurnRow[]> {
    return rows(await this.db.rpc('crm_inbox_turns'));
  }

  async unassigned(): Promise<string[]> {
    const found = rows(
      await this.db
        .from('conversations')
        .select('id')
        .is('assignee_id', null)
        .in('status', ['open', 'pending'])
        .eq('channel', 'whatsapp')
        .order('updated_at')
        .limit(BATCH),
    );
    return found.map((c) => c.id);
  }

  /** One call for the batch; a chat claimed meanwhile is skipped. The claimed ids. */
  async claimMany(pairs: readonly CrmClaimPair[]): Promise<string[]> {
    if (pairs.length === 0) return [];
    const p_pairs = pairs.map((p) => ({
      conversation_id: p.conversation_id,
      profile_id: p.profile_id,
    }));
    return rows(await this.db.rpc('crm_inbox_claim_many', { p_pairs }));
  }
}
