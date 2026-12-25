import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done } from '@/common/db/errors';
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

  /** Which of these rooms are on Agora now, and when we last closed each there. */
  async onAgora(rooms: readonly string[]): Promise<ReadonlyMap<string, string | null>> {
    const stored = await readChunked(rooms, (chunk) =>
      this.db
        .from('room_servers')
        .select('room, agora_closed_at')
        .in('room', chunk)
        .eq('server', 'agora'),
    );
    return new Map(stored.map(({ room, agora_closed_at }) => [room, agora_closed_at]));
  }

  async closed(room: string, at: string): Promise<void> {
    done(await this.db.from('room_servers').update({ agora_closed_at: at }).eq('room', room));
  }
}
