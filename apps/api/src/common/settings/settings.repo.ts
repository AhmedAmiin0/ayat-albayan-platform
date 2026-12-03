import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';

/** The `settings` rows behind SettingsService, which answers their errors. */
@Injectable()
export class SettingsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  rows() {
    return this.db.from('settings').select('key, value');
  }

  upsert(row: { key: string; value: boolean | string; actorId: string | null }) {
    return this.db
      .from('settings')
      .upsert({ key: row.key, value: row.value, updated_by: row.actorId });
  }
}
