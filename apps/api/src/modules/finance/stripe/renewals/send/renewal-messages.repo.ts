import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { studentOwnerIds } from '@/modules/sales/sales';
import type { RenewalMessage } from './send.types';

/** The queue a renewal's messages wait in, and who is told beside them (service role). */
@Injectable()
export class RenewalMessagesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** One row per dedup key (rule 8): how many are new, 0 when it already stands. */
  async queue(message: RenewalMessage): Promise<number> {
    const made = await this.db
      .from('messages')
      .upsert(message, { onConflict: 'dedup_key', ignoreDuplicates: true })
      .select('id');
    return rows(made).length;
  }

  /** The assistants who own the student; [] when nobody does. */
  owners(studentId: string): Promise<string[]> {
    return studentOwnerIds(this.db, studentId);
  }
}
