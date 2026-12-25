import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done } from '@/common/db/errors';

/** The one write of a «wait» verdict: the queued row comes due again at `until`. */
@Injectable()
export class AtSendRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async reschedule(id: string, until: Date): Promise<void> {
    const due = { scheduled_for: until.toISOString() };
    done(await this.db.from('messages').update(due).eq('id', id).eq('status', 'queued'));
  }
}
