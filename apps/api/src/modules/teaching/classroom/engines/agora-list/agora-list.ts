import { errorMessage } from '@ab/core';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { LiveRoom } from '@/modules/teaching/classroom/engines/room-control.port';
import { AgoraListRepo } from './agora-list.repo';
import { agedFrom, openRooms, sinceOf } from './agora-list.rule';

/** Agora's REST API lists no room's age, so its open rooms come from the seats and stays. */
@Injectable()
export class AgoraList {
  private readonly log = new Logger(AgoraList.name);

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
    return open.flatMap((room) => {
      const closedAt = here.get(room.name);
      return closedAt === undefined ? [] : [agedFrom(room, closedAt)];
    });
  }

  /** The room is closed by then: without this it only keeps its old age for who is back at once. */
  async closed(room: string, at: Date): Promise<void> {
    await this.repo.closed(room, at.toISOString()).catch((e: unknown) => {
      this.log.warn(`close of ${room}: ${errorMessage(e)}`);
    });
  }
}
