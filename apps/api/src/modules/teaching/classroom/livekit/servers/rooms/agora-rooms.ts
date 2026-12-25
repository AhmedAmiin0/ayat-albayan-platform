import { errorMessage } from '@ab/core';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { AgoraApi, type AgoraMonth, AgoraUsage } from '@/modules/teaching/classroom/agora';
import { TOKEN_TTL_S } from '@/modules/teaching/classroom/livekit/livekit-token';
import {
  AGORA_KEEPS,
  AGORA_OPENS,
  agoraHasHours,
  asksForAgora,
  mayStayOnAgora,
} from '@/modules/teaching/classroom/livekit/servers/room-server.rule';
import type { RoomVisit } from './room-visit.types';

/** What the hours are when they cannot be read: not counted, so no room opens there. */
const UNREAD: AgoraMonth = { used_minutes: 0, unheard: true };

/** Agora as a room server: whether a room may open or stay there, and closing its channel. */
@Injectable()
export class AgoraRooms {
  private readonly log = new Logger(AgoraRooms.name);

  constructor(
    @Inject(AgoraApi)
    private readonly api: Pick<AgoraApi, 'configured' | 'inside' | 'closeChannel'>,
    @Inject(AgoraUsage) private readonly usage: Pick<AgoraUsage, 'read'>,
  ) {}

  /** The AGORA_* keys are saved. */
  get configured(): boolean {
    return this.api.configured;
  }

  /** The rule of docs/81 §1; the month is read only when the rest of it holds. */
  async mayOpen({ room, engines, settings }: RoomVisit): Promise<boolean> {
    const mode = settings.classroom_server;
    if (!asksForAgora({ mode, engines, configured: this.configured })) return false;
    const month = await this.month(room);
    if (month.unheard) {
      this.log.warn(`${room} not on Agora: its hours are not being counted, see docs/81 §6`);
    }
    return agoraHasHours(month, settings.classroom_agora_hours);
  }

  /** A token is minted offline: Agora must have answered a call signed with its key. */
  async answers(room: string): Promise<boolean> {
    const inside = await this.api.inside(room);
    if (!AGORA_OPENS[inside]) this.log.warn(`${room} not on Agora: it answered ${inside}`);
    return AGORA_OPENS[inside];
  }

  /** A room stored on Agora; one another join opened a moment ago was just asked about. */
  async keeps({ room, engines, state }: RoomVisit): Promise<boolean> {
    if (!mayStayOnAgora({ engines, configured: this.configured })) return false;
    return state.server === null || AGORA_KEEPS[await this.api.inside(room)];
  }

  /**
   * For the life of every token minted for it, so nobody is left alone there. Best effort and not
   * awaited: it never fails or delays the join that moved the room.
   */
  close(room: string): void {
    void this.api.closeChannel(room, TOKEN_TTL_S).catch((e: unknown) => {
      this.log.warn(`close ${room} on Agora: ${errorMessage(e)}`);
    });
  }

  private month(room: string): Promise<AgoraMonth> {
    return this.usage.read().catch((e: unknown) => {
      this.log.warn(`hours of Agora for ${room}: ${errorMessage(e)}`);
      return UNREAD;
    });
  }
}
