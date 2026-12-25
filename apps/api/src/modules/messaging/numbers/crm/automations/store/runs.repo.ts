import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, pgError, rows } from '@/common/db/errors';
import type { RunRecord, RunsPageInput } from './store.types';

const RUN_COLUMNS = 'id, contact_id, state, end_reason, next_step, is_test, started_at, updated_at';
const OPEN = ['waiting', 'working'];

/** The run log, a contact's open runs and the staff stop. */
@Injectable()
export class AutomationRunsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Newest first, keyset on (started_at, id). */
  async page({ automationId, state, after, limit }: RunsPageInput): Promise<RunRecord[]> {
    let q = this.db
      .from('crm_automation_runs')
      .select(RUN_COLUMNS)
      .eq('automation_id', automationId)
      .order('started_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(limit);
    if (state !== null) q = q.eq('state', state);
    if (after !== null)
      q = q.or(`started_at.lt.${after.at},and(started_at.eq.${after.at},id.lt.${after.id})`);
    return rows(await q);
  }

  async names(contactIds: readonly string[]): Promise<Map<string, string | null>> {
    if (contactIds.length === 0) return new Map();
    const res = await this.db
      .from('contacts')
      .select('id, display_name')
      .in('id', [...contactIds]);
    return new Map(rows(res).map((c) => [c.id, c.display_name]));
  }

  async openCount(contactId: string): Promise<number> {
    const res = await this.db
      .from('crm_automation_runs')
      .select('id', { count: 'exact', head: true })
      .eq('contact_id', contactId)
      .in('state', OPEN);
    if (res.error) throw pgError(res.error);
    return res.count ?? 0;
  }

  /** Ends the contact's open runs; audited with the actor. */
  async stopForContact(contactId: string, actor: string): Promise<number> {
    const res = await this.db.rpc('crm_automation_end', {
      p_contact: contactId,
      p_reason: 'staff_stop',
      p_before: null,
      p_actor: actor,
    });
    return maybe(res);
  }
}
