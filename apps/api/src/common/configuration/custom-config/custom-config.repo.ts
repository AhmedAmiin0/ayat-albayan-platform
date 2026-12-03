import type { TablesInsert } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { CUSTOM_COLUMNS } from './custom-config.mapper';

/** The `custom_config` queries; the service answers their errors. */
@Injectable()
export class CustomConfigRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  list() {
    return this.db.from('custom_config').select(CUSTOM_COLUMNS).order('key');
  }

  find(key: string) {
    return this.db.from('custom_config').select(CUSTOM_COLUMNS).eq('key', key).maybeSingle();
  }

  publicRows() {
    return this.db.from('custom_config').select('key, value, is_public').eq('is_public', true);
  }

  upsert(row: TablesInsert<'custom_config'>) {
    return this.db.from('custom_config').upsert(row).select(CUSTOM_COLUMNS).single();
  }

  remove(key: string) {
    return this.db.from('custom_config').delete().eq('key', key).select('key');
  }
}
