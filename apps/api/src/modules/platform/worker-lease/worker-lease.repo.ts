import { instant } from '@ab/core';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, maybe } from '@/common/db/errors';

/** take_worker_lease's answer: the lease's new end, or null while another worker holds it. */
const takeAnswer = instant.nullable();

/** The worker lease rows (migration 20261219000800, docs/09 «Worker handover»). */
@Injectable()
export class WorkerLeaseRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** True = taken or renewed, false = another worker holds it; throws when no answer came. */
  async take(holder: string, ttlMs: number): Promise<boolean> {
    const args = { p_holder: holder, p_ttl_ms: ttlMs };
    return takeAnswer.parse(maybe(await this.db.rpc('take_worker_lease', args))) !== null;
  }

  /** Lets the lease go, only while `holder` still holds it. */
  async release(holder: string): Promise<void> {
    done(await this.db.rpc('release_worker_lease', { p_holder: holder }));
  }
}
