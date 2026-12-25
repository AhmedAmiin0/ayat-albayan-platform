import type { Json } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, one, rows } from '@/common/db/errors';
import type { BroadcastDraftWrite, BroadcastPageInput, BroadcastRecord } from './store.types';

export const BROADCAST_COLUMNS =
  'id, name, state, wait_reason, held_reason, sender_key, template_key, params, audience, ' +
  'starts_at, started_at, finished_at, per_minute, day_cap, people_total, left_out, ' +
  'tests_sent, last_test_at, copy_of, version, created_at';

interface DraftPatch {
  id: string;
  version: number;
  write: BroadcastDraftWrite;
}

/** crm_broadcasts (migration 20270102000100): service role only; the state moves in SQL. */
@Injectable()
export class CrmBroadcastsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(input: BroadcastPageInput): Promise<BroadcastRecord[]> {
    let query = this.db.from('crm_broadcasts').select(BROADCAST_COLUMNS);
    if (input.state !== null) query = query.eq('state', input.state);
    if (input.after !== null)
      query = query.or(
        `created_at.lt.${input.after.at},and(created_at.eq.${input.after.at},id.lt.${input.after.id})`,
      );
    return rows(
      await query
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(input.limit + 1)
        .overrideTypes<BroadcastRecord[], { merge: false }>(),
    );
  }

  async one(id: string): Promise<BroadcastRecord | null> {
    return maybe(
      await this.db
        .from('crm_broadcasts')
        .select(BROADCAST_COLUMNS)
        .eq('id', id)
        .maybeSingle()
        .overrideTypes<BroadcastRecord, { merge: false }>(),
    );
  }

  async create(input: { by: string; write: BroadcastDraftWrite & { copy_of?: string } }) {
    const row = { ...input.write, created_by: input.by };
    return one(await this.db.from('crm_broadcasts').insert(row).select('id').single()).id;
  }

  /** null: no draft of that id at that version (the caller reads why). */
  async patchDraft({ id, version, write }: DraftPatch): Promise<string | null> {
    const found = maybe(
      await this.db
        .from('crm_broadcasts')
        .update({ ...write, version: version + 1 })
        .eq('id', id)
        .eq('state', 'draft')
        .eq('version', version)
        .select('id')
        .maybeSingle(),
    );
    return found?.id ?? null;
  }

  /** The running campaigns' senders and caps, for «اليوم». */
  async running(): Promise<{ sender_key: string | null; day_cap: number }[]> {
    return rows(
      await this.db
        .from('crm_broadcasts')
        .select('sender_key, day_cap')
        .eq('state', 'running')
        .limit(20),
    );
  }

  /** A view the viewer owns, or null (contact_views are private). */
  async ownView(input: { id: string; owner: string }): Promise<Json | null> {
    const found = maybe(
      await this.db
        .from('contact_views')
        .select('filters')
        .eq('id', input.id)
        .eq('owner_id', input.owner)
        .maybeSingle(),
    );
    return found?.filters ?? null;
  }
}
