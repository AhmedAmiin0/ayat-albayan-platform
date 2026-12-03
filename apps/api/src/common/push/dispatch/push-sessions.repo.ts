import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';

/** The session reads of a device push; liveSessions and liveTokens answer their errors. */
@Injectable()
export class PushSessionsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  liveSessionIds(ids: string[]) {
    return this.db.rpc('push_live_sessions', { p_ids: ids });
  }

  deviceBindings(tokens: string[]) {
    return this.db
      .from('push_device_sessions')
      .select('token, profile_id, session_id, contested_at')
      .in('token', tokens);
  }
}
