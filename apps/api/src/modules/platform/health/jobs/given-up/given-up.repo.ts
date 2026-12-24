import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import type { GivenUpEvent } from './given-up.types';

/** Enough to name the kinds of two days; past it the newest win. */
const LIMIT = 200;

@Injectable()
export class GivenUpRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The events parked at or after `since`, newest first. */
  async parkedSince(since: Date): Promise<GivenUpEvent[]> {
    const { data, error } = await this.db
      .from('domain_events')
      .select('kind, parked_at')
      .gte('parked_at', since.toISOString())
      .order('parked_at', { ascending: false })
      .limit(LIMIT);
    if (error) throw pgError(error);
    return data.flatMap(({ kind, parked_at }) => (parked_at === null ? [] : [{ kind, parked_at }]));
  }
}
