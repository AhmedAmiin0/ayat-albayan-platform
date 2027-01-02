import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { readChunked } from '@/common/db/read-all';

/** A key holds two uuids, and the list travels in the address. */
const KEYS_CHUNK = 40;

@Injectable()
export class PushedBeforeRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Those of these dedup keys that already have a bell row. */
  async told(keys: readonly string[]): Promise<ReadonlySet<string>> {
    const given = await readChunked(
      keys,
      (chunk) => this.db.from('push_notifications').select('dedup_key').in('dedup_key', chunk),
      KEYS_CHUNK,
    );
    return new Set(given.map((row) => row.dedup_key));
  }
}
