import type { SupabaseClient } from '@supabase/supabase-js';
import { MAX_ROWS } from '@/common/db/read-all';
import { KeepError, unexpected } from './keep.error';
import { Rows } from './keep.schemas';
import type { KeepRow, KeptPlace } from './keep.types';

/** A client without the generated row types: the name of a place is a value here (tables.ts). */
type LooseDb = SupabaseClient;

export class KeepRepo {
  constructor(private readonly db: LooseDb) {}

  async rows(kept: KeptPlace): Promise<KeepRow[]> {
    const out: KeepRow[] = [];
    for (;;) {
      const page = await this.page(kept, out.length);
      out.push(...page);
      if (page.length < MAX_ROWS) return out;
    }
  }

  private async page(kept: KeptPlace, from: number): Promise<KeepRow[]> {
    const sorted = kept.key.reduce((query, column) => query.order(column), this.ask(kept));
    const { data, error, status } = await sorted.range(from, from + MAX_ROWS - 1);
    if (error) throw new KeepError(`reading ${kept.place} failed (status ${String(status)})`);
    const rows = Rows.safeParse(data);
    if (!rows.success) throw unexpected(kept.place);
    return rows.data;
  }

  private ask({ from, place, key, read }: KeptPlace) {
    const columns = [...new Set([...key, ...read])].join(', ');
    if (from === 'function') return this.db.rpc(place).select(columns);
    return this.db.from(place).select(columns);
  }
}
