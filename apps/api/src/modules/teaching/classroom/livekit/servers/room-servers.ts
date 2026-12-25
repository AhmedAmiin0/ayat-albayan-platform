import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import { RoomServerRepo } from './room-server.repo';
import type { LivekitServer, RoomAsk, RoomPlace, RoomServer } from './room-servers.types';
import { AgoraRooms, LivekitRooms, type RoomVisit } from './rooms';

/**
 * Picks the server of a room at its first join (docs/80 §2, docs/82 §1) and keeps every later join
 * there: people on two servers never meet, so a room with anyone inside does not move, but for a
 * client that cannot run Agora. The stored row decides between two joins at once.
 */
@Injectable()
export class RoomServers {
  private readonly log = new Logger(RoomServers.name);

  /** What the stored server means for this join; only a LiveKit answer may differ from it. */
  private readonly stays: Record<RoomServer, (v: RoomVisit) => Promise<RoomServer>> = {
    local: (v) => this.onLivekit(v, 'local'),
    cloud: async (v) => this.onLivekit(v, await this.livekit.keep(v)),
    agora: async (v) => ((await this.agora.keeps(v)) ? 'agora' : this.leaveAgora(v)),
  };

  constructor(
    @Inject(RoomServerRepo)
    private readonly repo: Pick<RoomServerRepo, 'state' | 'pin' | 'leaveAgora'>,
    @Inject(ClassroomSettings) private readonly settings: ClassroomSettings,
    @Inject(LivekitRooms) private readonly livekit: LivekitRooms,
    @Inject(AgoraRooms) private readonly agora: AgoraRooms,
  ) {}

  async admit(ask: RoomAsk, now: Date): Promise<RoomPlace> {
    const [state, settings] = await Promise.all([this.repo.state(ask.room), this.settings.read()]);
    const visit: RoomVisit = { ...ask, state, settings, now };
    const stored = state.server ?? (await this.open(visit));
    const server = await this.stays[stored](visit);
    if (server === 'agora') return { on: 'agora' };
    return { on: 'livekit', livekit: this.livekit.settingsOf(server, ask.local) };
  }

  /** With one server only there is nothing to remember, and a later choice stays open. */
  private async open(v: RoomVisit): Promise<RoomServer> {
    const onAgora = await this.opensOnAgora(v);
    const server = onAgora ? 'agora' : await this.livekit.pick(v);
    if (!this.livekit.hasCloud && !this.agora.configured) return server;
    const pinned = await this.repo.pin(v.room, server, onAgora ? this.agora.appId : null);
    this.log.log(`${v.room} on ${pinned}, cloud minutes this month: ${v.state.used_minutes}`);
    return pinned;
  }

  private async opensOnAgora(v: RoomVisit): Promise<boolean> {
    if (!(await this.agora.mayOpen(v))) return false;
    const [answers, occupied] = await Promise.all([
      this.agora.answers(v.room),
      this.livekit.occupied(v),
    ]);
    return answers && !occupied;
  }

  private onLivekit({ room, state }: RoomVisit, server: LivekitServer): Promise<LivekitServer> {
    if (state.server !== null) this.agora.closeLeftOver(room);
    return Promise.resolve(server);
  }

  /** Closed on Agora too: whoever was still there rejoins, and lands on the new server. */
  private async leaveAgora(v: RoomVisit): Promise<LivekitServer> {
    const server = await this.repo.leaveAgora(v.room, await this.livekit.pick(v));
    this.agora.close(v.room);
    this.log.log(`${v.room} left Agora for ${server}`);
    return server;
  }
}
