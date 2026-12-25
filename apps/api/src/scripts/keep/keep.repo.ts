import type { SupabaseClient } from '@supabase/supabase-js';
import { MAX_ROWS } from '@/common/db/read-all';
import { KeepError } from './keep.error';
import { Rows } from './keep.schemas';
import type { KeepRow, KeptTable } from './keep.types';

/** A client without the generated row types: the table name is a value here (tables.ts). */
type LooseDb = SupabaseClient;

export class KeepRepo {
  constructor(private readonly db: LooseDb) {}

  async rows(kept: KeptTable): Promise<KeepRow[]> {
    const out: KeepRow[] = [];
    for (;;) {
      const page = await this.page(kept, out.length);
      out.push(...page);
      if (page.length < MAX_ROWS) return out;
    }
  }

  private async page({ table, key, read }: KeptTable, from: number): Promise<KeepRow[]> {
    const columns = [...new Set([...key, ...read])].join(', ');
    const base = this.db.from(table).select(columns);
    const sorted = key.reduce((query, column) => query.order(column), base);
    const { data, error, status } = await sorted.range(from, from + MAX_ROWS - 1);
    if (error) throw new KeepError(`reading ${table} failed (status ${String(status)})`);
    return Rows.parse(data);
  }
}
