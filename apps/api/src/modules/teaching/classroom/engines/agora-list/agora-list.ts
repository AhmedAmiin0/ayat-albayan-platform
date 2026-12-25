import { Inject, Injectable } from '@nestjs/common';
import type { LiveRoom } from '@/modules/teaching/classroom/engines/room-control.port';
import { AgoraListRepo } from './agora-list.repo';
import { openRooms, sinceOf } from './agora-list.rule';

/** Agora's REST API lists no room's age, so its open rooms come from the seats and stays. */
@Injectable()
export class AgoraList {
  constructor(
    @Inject(AgoraListRepo) private readonly repo: Pick<AgoraListRepo, keyof AgoraListRepo>,
  ) {}

  async open(now: Date): Promise<LiveRoom[]> {
    const since = sinceOf(now);
    const [joins, leaves] = await Promise.all([
      this.repo.joinsSince(since),
      this.repo.leavesSince(since),
    ]);
    const open = openRooms(joins, leaves);
    const here = await this.repo.onAgora(open.map(({ name }) => name));
    return open.filter(({ name }) => here.has(name));
  }
}
