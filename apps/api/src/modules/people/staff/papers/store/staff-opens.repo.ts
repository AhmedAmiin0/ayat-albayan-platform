import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done } from '@/common/db/errors';
import type { OpenedPaper } from './store.types';

/** staff_opens: who looked at which paper; the database takes no change and no removal. */
@Injectable()
export class StaffOpensRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Throws when the line is not written, so nobody sees a paper without one. */
  async write({ memberId, paperId, openedBy }: OpenedPaper): Promise<void> {
    const line = { member_id: memberId, subject_id: paperId, opened_by: openedBy };
    done(await this.db.from('staff_opens').insert({ ...line, what: 'paper' }));
  }
}
