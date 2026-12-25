import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, one } from '@/common/db/errors';
import { agoraMonthSchema } from './agora-usage.schemas';
import type { AgoraMonth, AgoraStay } from './agora-usage.types';

/** agora_stays and the join times of agora_seats: service role only. */
@Injectable()
export class AgoraUsageRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async month(): Promise<AgoraMonth> {
    return agoraMonthSchema.parse(one(await this.db.rpc('agora_usage').single()));
  }

  /** The newest join wins: a seat that reconnects is inside again from then on. */
  async stampJoined(uid: number, at: string): Promise<void> {
    const seat = this.db.from('agora_seats').update({ joined_at: at }).eq('uid', uid);
    done(await seat.or(`joined_at.is.null,joined_at.lt.${at}`));
  }

  async addStay(stay: AgoraStay): Promise<void> {
    const once = { onConflict: 'notice_id', ignoreDuplicates: true };
    done(await this.db.from('agora_stays').upsert(stay, once));
  }
}
