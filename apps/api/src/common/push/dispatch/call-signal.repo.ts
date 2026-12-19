import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import { liveTokens } from './push.sessions';

/** The live tokens of the given logins whose phone has the lesson call screen (docs/79 §3). */
@Injectable()
export class CallSignalRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async callTokens(ids: readonly string[]): Promise<string[]> {
    if (ids.length === 0) return [];
    const { data, error } = await this.db
      .from('profiles')
      .select('id, push_tokens')
      .in('id', [...ids])
      .is('disabled_at', null);
    if (error) throw pgError(error);
    return (await liveTokens(this.db, data)).flatMap((p) => p.call_tokens);
  }
}
