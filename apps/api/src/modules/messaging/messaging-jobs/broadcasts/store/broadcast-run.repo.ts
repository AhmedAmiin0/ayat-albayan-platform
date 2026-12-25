import type { Json } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, pgError, rows } from '@/common/db/errors';

/** crm_broadcast_move's arguments (migration 20270102000130). */
export interface BroadcastMoveArgs {
  id: string;
  actor: string | null;
  from: string;
  to: string;
  version: number;
  seen: Json;
}

/** The campaigns' writes and the job's reads; every state change goes through SQL. */
@Injectable()
export class BroadcastRunRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * crm_broadcasts_enabled as stored now: a cache could keep a switched-off campaign sending
   * (rule 16). Only a stored JSON true is on; a failed read throws.
   */
  async sectionOn(): Promise<boolean> {
    const { data, error } = await this.db
      .from('settings')
      .select('value')
      .eq('key', 'crm_broadcasts_enabled')
      .maybeSingle();
    if (error) throw pgError(error);
    return data?.value === true;
  }

  async sendCheck(messageId: string): Promise<Json> {
    return maybe(await this.db.rpc('crm_broadcast_send_check', { p_message: messageId }));
  }

  /** The raw answer, or the database error (estimate_changed carries its counts in details). */
  move(a: BroadcastMoveArgs) {
    const args = {
      p_id: a.id,
      p_actor: a.actor,
      p_from: a.from,
      p_to: a.to,
      p_version: a.version,
      p_seen: a.seen,
    };
    return this.db.rpc('crm_broadcast_move', args);
  }

  async pauseAll(reason: string): Promise<number> {
    return maybe(await this.db.rpc('crm_broadcasts_pause_all', { p_reason: reason }));
  }

  async slice(p: Json): Promise<Json> {
    return maybe(await this.db.rpc('crm_broadcast_slice', { p }));
  }

  async test(id: string, viewer: string): Promise<Json> {
    return maybe(await this.db.rpc('crm_broadcast_test', { p_id: id, p_viewer: viewer }));
  }

  /** Scheduled campaigns whose time has come. */
  async due(now: Date): Promise<{ id: string; version: number }[]> {
    return rows(
      await this.db
        .from('crm_broadcasts')
        .select('id, version')
        .eq('state', 'scheduled')
        .lte('starts_at', now.toISOString())
        .order('starts_at')
        .limit(20),
    );
  }
}
