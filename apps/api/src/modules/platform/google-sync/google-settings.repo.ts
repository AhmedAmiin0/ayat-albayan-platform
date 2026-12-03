import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';

/** The google rows of the `settings` table; GoogleSettings answers their errors. */
@Injectable()
export class GoogleSettingsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  read(keys: readonly string[]) {
    return this.db.from('settings').select('key, value').in('key', keys);
  }

  upsert(row: { key: string; value: string | number | boolean; actorId: string }) {
    return this.db
      .from('settings')
      .upsert({ key: row.key, value: row.value, updated_by: row.actorId });
  }
}
