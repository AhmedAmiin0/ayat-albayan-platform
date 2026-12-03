import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import type { Earned } from './commission-bell.types';

/** An earning this recent is news; an older one was told already, or before this bell existed. */
const FRESH_MS = 5 * 60_000;

@Injectable()
export class CommissionBellRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  // Reads the academy's commission audit rows (audit_log_entity_idx leads with entity) to find
  // the last FRESH_MS; fine for thousands of them, an (entity, at) index if they ever reach the
  // hundreds of thousands.
  async freshEvents(now: Date): Promise<{ id: string; entity_id: string }[]> {
    const since = new Date(now.getTime() - FRESH_MS).toISOString();
    return rows(
      await this.db
        .from('audit_log')
        .select('id, entity_id')
        .eq('entity', 'assistant_commissions')
        .in('action', ['earn', 'reinstate'])
        .gte('at', since),
    );
  }

  async earned(ids: string[]): Promise<Earned[]> {
    return rows(
      await this.db
        .from('assistant_commissions')
        .select('id, assistant_id, amount, currency, student:students(code, name)')
        .in('id', ids)
        .eq('status', 'earned')
        .overrideTypes<Earned[], { merge: false }>(),
    );
  }
}
