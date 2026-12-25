import type { Db } from '@/common/db/db.module';

/** A refused read. Its text goes to the deploy's log: never an address, a key or the answer. */
export class RowCheckError extends Error {}

export class RowCheckRepo {
  constructor(private readonly db: Db) {}

  /** How many rows came back of the one asked for (roles is tiny and never empty). */
  async rows(ms: number): Promise<number> {
    const signal = AbortSignal.timeout(ms);
    const answer = await this.db.from('roles').select('id').limit(1).abortSignal(signal);
    if (answer.error) throw new RowCheckError(`the read failed (status ${answer.status})`);
    return answer.data.length;
  }
}
