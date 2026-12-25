import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { readAll, readChunked } from '@/common/db/read-all';
import type { AgoraJoined, AgoraLeft } from './agora-list.types';

/** What Agora told us of its rooms (docs/82 §5): service role only. */
@Injectable()
export class AgoraListRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  joinsSince(since: string): Promise<AgoraJoined[]> {
    return readAll((from, to) =>
      this.db
        .from('agora_seats')
        .select('uid, room, joined_at')
        .gt('joined_at', since)
        .is('removed_at', null)
        .order('joined_at')
        .order('uid')
        .range(from, to),
    );
  }

  leavesSince(since: string): Promise<AgoraLeft[]> {
    return readAll((from, to) =>
      this.db
        .from('agora_stays')
        .select('uid, room, seconds, left_at')
        .gt('left_at', since)
        .order('left_at')
        .order('notice_id')
        .range(from, to),
    );
  }

  /** Which of these rooms are on Agora now. */
  async onAgora(rooms: readonly string[]): Promise<ReadonlySet<string>> {
    const stored = await readChunked(rooms, (chunk) =>
      this.db.from('room_servers').select('room').in('room', chunk).eq('server', 'agora'),
    );
    return new Set(stored.map(({ room }) => room));
  }
}
