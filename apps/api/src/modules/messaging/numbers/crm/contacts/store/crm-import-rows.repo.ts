import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, maybe } from '@/common/db/errors';
import { readAll } from '@/common/db/read-all';
import { chunks } from './chunks';
import type { CrmHeldRow, CrmImportRowRecord } from './store.types';

const ROW = 'row_no, cells, state, reason';
/** Row numbers go into the URL of an `.in()` filter. */
const ROW_NOS_PER_URL = 500;
/** The reason of a row folded into an earlier row of the same file. */
export const REPEATED = 'repeated';
const HELD = 'state.eq.invalid,reason.eq.academy_number';

const kindOf = (h: CrmHeldRow): string => `${h.state}|${h.reason}`;

/** contact_import_rows: one parsed row each, keyed (import_id, row_no). */
@Injectable()
export class CrmImportRowsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * Every row in row order: bounded by the upload's 5,000-row limit. 'held': the rows the
   * invalid-rows download lists, the invalid ones and the academy's own numbers the run skipped.
   */
  async all(id: string, only?: 'held'): Promise<CrmImportRowRecord[]> {
    return readAll((from, to) => {
      const q = this.db.from('contact_import_rows').select(ROW).eq('import_id', id);
      return (only === undefined ? q : q.or(HELD)).order('row_no').range(from, to);
    });
  }

  async first(id: string): Promise<string[]> {
    const row = maybe(
      await this.db
        .from('contact_import_rows')
        .select('cells')
        .eq('import_id', id)
        .eq('row_no', 1)
        .maybeSingle(),
    );
    return row?.cells ?? [];
  }

  async repeated(id: string): Promise<number> {
    const { count, error } = await this.db
      .from('contact_import_rows')
      .select('row_no', { count: 'exact', head: true })
      .eq('import_id', id)
      .eq('reason', REPEATED);
    done({ error });
    return count ?? 0;
  }

  /** Rows the plan holds back (invalid, or a repeat); a row already done stays done. */
  async hold(id: string, held: readonly CrmHeldRow[]): Promise<void> {
    const kinds = [...new Set(held.map(kindOf))];
    const writes = kinds.flatMap((kind) => {
      const group = held.filter((h) => kindOf(h) === kind);
      const nos = chunks(
        group.map((h) => h.row_no),
        ROW_NOS_PER_URL,
      );
      const { state, reason } = group[0] ?? { state: 'invalid', reason: '' };
      return nos.map((list) =>
        this.db
          .from('contact_import_rows')
          .update({ state, reason, done_at: new Date().toISOString() })
          .eq('import_id', id)
          .eq('state', 'pending')
          .in('row_no', list),
      );
    });
    for (const w of await Promise.all(writes)) done(w);
  }
}
