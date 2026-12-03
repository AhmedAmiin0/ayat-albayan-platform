import type { TablesInsert } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done } from '@/common/db/errors';

@Injectable()
export class AuditRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async insert(row: TablesInsert<'audit_log'>): Promise<void> {
    done(await this.db.from('audit_log').insert(row));
  }
}
