import { errorMessage, retry } from '@ab/core';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { sleep } from '@/common/infra/cache/sleep';
import { AgoraApi, type AgoraMonth, AgoraUsage } from '@/modules/teaching/classroom/agora';
import { TOKEN_TTL_S } from '@/modules/teaching/classroom/livekit/livekit-token';
import { RoomServerRepo } from '@/modules/teaching/classroom/livekit/servers/room-server.repo';
import {
  AGORA_KEEPS,
  AGORA_OPENS,
  agoraDecidesAgain,
  agoraHasHours,
  asksForAgora,
  mayStayOnAgora,
} from '@/modules/teaching/classroom/livekit/servers/room-server.rule';
import type { RoomVisit } from './room-visit.types';

/** What the hours are when they cannot be read: not counted, so no room opens there. */
const UNREAD: AgoraMonth = { used_minutes: 0, unheard: true };

/** An outage of seconds must not leave someone talking alone in a room that moved. */
const CLOSE_AGAIN_MS = [1_000, 4_000, 15_000];

/** Agora as a room server: whether a room may open or stay there, and closing its channel. */
@Injectable()
export class AgoraRooms {
  private readonly log = new Logger(AgoraRooms.name);

  constructor(
    @Inject(AgoraApi)
    private readonly api: Pick<AgoraApi, 'configured' | 'appId' | 'inside' | 'closeChannel'>,
    @Inject(AgoraUsage) private readonly usage: Pick<AgoraUsage, 'read'>,
    @Inject(RoomServerRepo) private readonly repo: Pick<RoomServerRepo, 'openingOf'>,
  ) {}

  /** The AGORA_* keys are saved. */
  get configured(): boolean {
    return this.api.configured;
  }

  /** The project of Agora a room would open in now. */
  get appId(): string | null {
    return this.api.appId;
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
  async keeps(v: RoomVisit): Promise<boolean> {
    if (!mayStayOnAgora({ engines: v.engines, configured: this.configured })) return false;
    return v.state.server === null || this.keepsStored(v);
  }

  /**
   * For the life of every token minted for it, so nobody is left alone there. Best effort and not
   * awaited: it never fails or delays the join that moved the room.
   */
  close(room: string): void {
    void this.closed(room).catch(this.warnOf(`close ${room} on Agora`));
  }

  /** At each later join of a room on LiveKit, in case the close of its move never got through. */
  closeLeftOver(room: string): void {
    if (!this.configured) return;
    const check = this.repo.openingOf(room).then((opening) => {
      return opening?.opened_on === 'agora' ? this.closed(room) : undefined;
    });
    void check.catch(this.warnOf(`close ${room} on Agora again`));
  }

  private async keepsStored(v: RoomVisit): Promise<boolean> {
    const { room, state, now } = v;
    const [inside, opening] = await Promise.all([this.api.inside(room), this.repo.openingOf(room)]);
    // Two projects of Agora are two channels of the same name: its people would never meet.
    const isOurs = opening?.agora_app_id === this.appId;
    if (!isOurs || !AGORA_KEEPS[inside]) return false;
    return !agoraDecidesAgain(inside, state, now) || this.mayOpen(v);
  }

  private closed(room: string): Promise<void> {
    const giveUp = () => !this.configured;
    const close = () => this.api.closeChannel(room, TOKEN_TTL_S);
    return retry(close, { delays: CLOSE_AGAIN_MS, sleep, giveUp });
  }

  private warnOf(what: string): (e: unknown) => void {
    return (e) => this.log.warn(`${what}: ${errorMessage(e)}`);
  }

  private month(room: string): Promise<AgoraMonth> {
    return this.usage.read().catch((e: unknown) => {
      this.log.warn(`hours of Agora for ${room}: ${errorMessage(e)}`);
      return UNREAD;
    });
  }
}
