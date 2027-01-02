import type { Permission } from '@ab/catalog';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { maybe } from '@/common/db/errors';
import { readChunked } from '@/common/db/read-all';
import { parseStoredJson } from '@/common/db/stored-json';
import { staffEndingRowSchema, type StaffEndingRow } from './rows';
import type { EndingDays } from './store.types';

const ACTS_ON_PAPERS: Permission = 'staff.papers';
/** A notice's key is three times as long as a uuid, and the list travels in the address. */
const KEYS_CHUNK = 40;
const endingRows = z.array(staffEndingRowSchema);

/** What the notices about papers are worked out from: what ends, whom to tell, who was told. */
@Injectable()
export class PaperNoticesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The accepted papers and the contracts whose last day lies in these days, a person each. */
  async ending({ from, until }: EndingDays): Promise<StaffEndingRow[]> {
    const res = await this.db.rpc('staff_papers_ending', { p_from: from, p_until: until });
    const at = { table: 'staff_papers_ending', column: 'people' };
    return parseStoredJson(endingRows, maybe(res), at);
  }

  /** The logins that may add, accept and delete papers. */
  async holders(): Promise<string[]> {
    return maybe(await this.db.rpc('profiles_holding', { p_key: ACTS_ON_PAPERS }));
  }

  /** Those of these dedup keys that already have a bell row. */
  async told(keys: readonly string[]): Promise<Set<string>> {
    const read = (chunk: string[]) =>
      this.db.from('push_notifications').select('dedup_key').in('dedup_key', chunk);
    const given = await readChunked([...keys], read, KEYS_CHUNK);
    return new Set(given.map((row) => row.dedup_key));
  }
}
