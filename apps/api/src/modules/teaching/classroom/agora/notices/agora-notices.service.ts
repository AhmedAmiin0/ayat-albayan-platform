import { errorMessage } from '@ab/core';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { AgoraSeats } from '@/modules/teaching/classroom/agora/seats';
import { AgoraUsage } from '@/modules/teaching/classroom/agora/usage';
import { RoomPresenceService } from '@/modules/teaching/classroom/live/room-presence.service';
import { targetOfRoom } from '@/modules/teaching/classroom/recordings/recording-target';
import type { AgoraNotice, NoticeKind } from './agora-notice.types';
import { RoomOnAgora } from './room-on-agora';

/**
 * What a notice changes: the hours used, and who is inside. Never throws, and one part's failure
 * never stops the other: Agora must get its answer, or it sends the notice again.
 */
@Injectable()
export class AgoraNotices {
  private readonly log = new Logger(AgoraNotices.name);

  private readonly count: Record<NoticeKind, (n: AgoraNotice) => Promise<void>> = {
    joined: ({ uid, at }) => this.usage.joined(uid, at),
    left: ({ id, room, uid, seconds, at }) =>
      this.usage.left({ notice_id: id, room, uid, seconds, left_at: at }),
    finished: () => Promise.resolve(),
  };

  /** Whose notice it is; '' is the whole room, null nobody we know (a screen, a strange number). */
  private readonly who: Record<NoticeKind, (n: AgoraNotice) => Promise<string | null>> = {
    joined: (n) => this.identityOf(n),
    left: (n) => this.identityOf(n),
    finished: () => Promise.resolve(''),
  };

  constructor(
    @Inject(AgoraUsage) private readonly usage: Pick<AgoraUsage, 'joined' | 'left'>,
    @Inject(RoomOnAgora) private readonly room: Pick<RoomOnAgora, 'accepts'>,
    @Inject(AgoraSeats) private readonly seats: Pick<AgoraSeats, 'byUid'>,
    @Inject(RoomPresenceService) private readonly presence: Pick<RoomPresenceService, 'record'>,
  ) {}

  /** A room we did not name is the test call of Agora's console: nothing to do. */
  async take(notice: AgoraNotice, now: Date): Promise<void> {
    if (targetOfRoom(notice.room) === null) return;
    const parts = [this.count[notice.kind](notice), this.mark(notice, now)];
    await Promise.all(parts.map((part) => part.catch((e: unknown) => this.warn(notice, e))));
  }

  private async mark(notice: AgoraNotice, now: Date): Promise<void> {
    if (!(await this.room.accepts(notice))) return;
    const identity = await this.who[notice.kind](notice);
    if (identity === null) return;
    const { kind, room, at } = notice;
    // Agora has no id of one connection, so there is no sid and no start of it.
    await this.presence.record({ kind, room, identity, sid: '', joinedAt: null, at }, now);
  }

  private async identityOf({ uid, room }: AgoraNotice): Promise<string | null> {
    const seat = await this.seats.byUid(uid);
    return seat?.room === room ? seat.identity : null;
  }

  private warn({ kind, room }: AgoraNotice, e: unknown): void {
    this.log.warn(`agora ${kind} ${room}: ${errorMessage(e)}`);
  }
}
