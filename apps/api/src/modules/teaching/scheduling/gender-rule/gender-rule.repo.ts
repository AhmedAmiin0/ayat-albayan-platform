import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done } from '@/common/db/errors';

@Injectable()
export class GenderRuleRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** gender_rule.changed: who hears it reads the present value itself. */
  async changed(actorId: string): Promise<void> {
    const event = { p_kind: 'gender_rule.changed', p_payload: { by_id: actorId } };
    done(await this.db.rpc('enqueue_domain_event', event));
  }
}
